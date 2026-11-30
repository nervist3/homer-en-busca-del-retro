# Rehace los modelos de Meshy para el juego sin "grietas": reduce la malla del original, le da UVs nuevas
# con islas grandes y margen, y hornea solo el color desde el original de alta resoluciÃ³n.
# Por quÃ©: la textura de Meshy son miles de parches diminutos sin margen; al achicarla (y con mipmaps)
# se cuelan los colores de parches vecinos y del fondo negro como lÃ­neas y manchas.
# Reemplaza a reducir.mjs. Uso (Blender 5.3 en segundo plano, desde la carpeta modelos):
#   blender -b --factory-startup -P rehornear.py                      -> todos los de LISTA a props/ y cerca/
#   blender -b --factory-startup -P rehornear.py -- bus_rojo valla    -> solo esos
#   blender -b --factory-startup -P rehornear.py -- <original.glb> <salida.glb> <triÃ¡ngulos> <lado textura>
import bpy, bmesh, sys, math, os, tempfile

AQUI = os.path.dirname(os.path.abspath(__file__))
# [fragmento del nombre original, nombre corto, triÃ¡ngulos lejos, lado de textura lejos]
LISTA = [
  ['Deodorant', 'desodorante', 1500, 256], ['67_Speech', 'globo67', 1200, 512], ['Blue_Pickup', 'camioneta_azul', 2000, 512],
  ['Empanada', 'empanada', 1200, 256], ['Greenline', 'bus_verde', 5000, 512], ['Green_Pickup', 'camioneta_verde', 5000, 512],
  ['Low_Poly_Palm', 'palmera1', 3000, 256], ['Red_Bus', 'bus_rojo', 5000, 512], ['Mesh_19', 'pala', 3000, 256], ['Streetlamp', 'farol', 2000, 256],
  ['_palm_tree', 'palmera2', 3000, 256], ['Smiley', 'verity', 1500, 256], ['brick', 'ladrillo', 1000, 256], ['Moka', 'cafetera', 2000, 256], ['low_poly_', 'bus_claro', 5000, 512],
  ['Cartoon_Dog', 'perro', 2500, 256], ['monster_energy', 'lata', 1200, 256], ['stylized_sneaker', 'zapato', 1500, 256], ['Mystery_Cube', 'caja', 1500, 256],
  ['Barricade', 'valla', 1800, 256], ['fantasy_tree', 'arbol', 1000, 256], ['AI_model_2026', 'fuente', 4300, 256], ['Winter_Lantern', 'farolillo', 1200, 256],
  ['Harbor_Skiff', 'bote', 2500, 256], ['Traffic_Cone', 'cono', 400, 128], ['Brick_Ramp', 'rampa_ladrillo', 1500, 256], ['Male_Game', 'persona', 2500, 256],
  ['Golden_Veil', 'velo', 4000, 512], ['pelican', 'pelicano', 1200, 256],
  # fase 11 (texto a 3D). El carrito trae un letrero con letras sobre el toldo: se corta lo que pase del 82 % del alto.
  # Cava y carro: si la reducción se come los espejos no importa (el juego los estira al ancho del carril)
  ['Fase11_Buseta_PorPuesto', 'porpuesto', 3000, 512], ['Fase11_Camion_Cava', 'cava', 3000, 512, {'medir': False, 'voxel': 0.006}],
  ['Fase11_Carro_Bajo', 'carro', 2500, 512, {'medir': False, 'voxel': 0.006}], ['Fase11_Carrito_Perros', 'carrito', 2000, 256, {'tope': 0.82}],
]
SIN_CERCA = ['rampa_ladrillo']
# monumentos: solo versiÃ³n lejana (el juego no tiene detallada)
MONUMENTOS = [['basilica/basilica.glb', 'basilica', 12000, 1024], ['chinita/chinita.glb', 'monumento', 12000, 1024]]
# de cerca: el detalle va en la textura, asÃ­ que basta el triple de triÃ¡ngulos (antes 6 veces, hasta 20.000)
CERCA = lambda tri: min(10000, tri * 3)


def procesar(origen, salida, meta, lado, tope=None, medir=True, voxel=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=origen)
    mallas = [o for o in sc.objects if o.type == 'MESH']
    for o in sc.objects: o.select_set(o in mallas)
    bpy.context.view_layer.objects.active = mallas[0]
    if len(mallas) > 1: bpy.ops.object.join()
    alto = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if tope:  # quita lo que sobresale arriba (letreros con letras)
        bm = bmesh.new(); bm.from_mesh(alto.data)
        z0 = min(v.co.z for v in bm.verts); z1 = max(v.co.z for v in bm.verts)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > z0 + (z1 - z0) * tope], context='VERTS')
        bm.to_mesh(alto.data); bm.free(); alto.data.update()
    tam = max(alto.dimensions)
    # solo interesa el color: sin metal (un metal hornea su color en negro)
    for m in alto.data.materials:
        for n in m.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED':
                for nombre, valor in (('Metallic', 0.0), ('Transmission Weight', 0.0)):
                    e = n.inputs.get(nombre)
                    if e:
                        for l in list(e.links): m.node_tree.links.remove(l)
                        e.default_value = valor

    # copia reducida: soldar costuras (si no, la reducciÃ³n abre agujeros) y simplificar
    bajo = alto.copy(); bajo.data = alto.data.copy(); bajo.name = 'Mesh_0'; sc.collection.objects.link(bajo)
    bm = bmesh.new(); bm.from_mesh(bajo.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=tam * 1e-5)
    bm.to_mesh(bajo.data); bm.free()
    while bajo.data.uv_layers: bajo.data.uv_layers.remove(bajo.data.uv_layers[0])
    bajo.data.materials.clear()
    caras = len(bajo.data.polygons)
    for o in sc.objects: o.select_set(False)
    bajo.select_set(True); bpy.context.view_layer.objects.active = bajo
    if voxel:  # malla que el reductor no logra bajar (se queda en ~13.000): se rehace con vóxeles de `voxel` × tamaño
        r = bajo.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = tam * voxel
        bpy.ops.object.modifier_apply(modifier='r')
        caras = len(bajo.data.polygons) * 2  # cuadros: dos triángulos cada uno
    soldada = bajo.data
    # si reducir se come una punta (hojas de palmera) el modelo cambia de medida: se reintenta con mÃ¡s triÃ¡ngulos
    for intento in range(4):
        bajo.data = soldada.copy()
        if caras > meta:
            d = bajo.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, meta * 1.5 ** intento / caras); d.use_collapse_triangulate = True
        bajo.modifiers.new('t', 'TRIANGULATE')
        for mod in list(bajo.modifiers): bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.context.view_layer.update()
        if not medir or all(b >= a * 0.98 for a, b in zip(alto.dimensions, bajo.dimensions)): break
        print('  medidas', [round(v, 2) for v in bajo.dimensions], 'de', [round(v, 2) for v in alto.dimensions], '-> mÃ¡s triÃ¡ngulos', flush=True)

    # UVs nuevas: islas grandes con 2 pÃ­xeles de separaciÃ³n (mÃ¡s margen roba resoluciÃ³n)
    bajo.data.uv_layers.new(name='UVMap')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=2 / lado)
    bpy.ops.object.mode_set(mode='OBJECT')

    # hornear solo color, del original a la copia; el margen rellena los huecos entre islas
    img = bpy.data.images.new('Image_0', lado, lado, alpha=False)
    mat = bpy.data.materials.new('Material_0'); mat.use_nodes = True
    nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Metallic'].default_value = 0.0; bsdf.inputs['Roughness'].default_value = 1.0
    tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = img
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    nt.nodes.active = tex
    bajo.data.materials.append(mat)
    for p in bajo.data.polygons: p.use_smooth = True  # rayos de horneado sin huecos entre caras planas
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 16
    alto.select_set(True); bajo.select_set(True); bpy.context.view_layer.objects.active = bajo
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, use_selected_to_active=True, cage_extrusion=tam * 0.02,
                        max_ray_distance=tam * 0.06, margin=max(8, lado // 16), margin_type='EXTEND', target='IMAGE_TEXTURES')
    for p in bajo.data.polygons: p.use_smooth = False
    tmp = os.path.join(tempfile.gettempdir(), 'rehornear_' + os.path.basename(salida) + '.png')
    img.filepath_raw = tmp; img.file_format = 'PNG'; img.save()

    # exportar solo la copia: una malla, sin normales (el juego las calcula), textura WebP
    bpy.data.objects.remove(alto)
    for o in sc.objects: o.select_set(o == bajo)
    opciones = dict(filepath=salida, export_format='GLB', use_selection=True, export_normals=False, export_tangents=False,
                    export_texcoords=True, export_materials='EXPORT', export_image_format='WEBP', export_image_quality=82 if lado < 1024 else 70,  # 1024 pesaba 20 % más que antes
                    export_yup=True, export_apply=True, export_animations=False, export_vertex_color='NONE')
    validas = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
    bpy.ops.export_scene.gltf(**{k: v for k, v in opciones.items() if k in validas})
    os.remove(tmp)
    print('LISTO', os.path.relpath(salida, AQUI), caras, '->', len(bajo.data.polygons), 'tri |', round(os.path.getsize(salida) / 1024), 'KB |',
          ' x '.join(f'{v:.2f}' for v in bajo.dimensions), flush=True)


args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if len(args) == 4 and args[0].lower().endswith('.glb'):
    procesar(args[0], args[1], int(args[2]), int(args[3]))
else:
    extra = os.path.join(AQUI, 'extra'); archivos = sorted(f for f in os.listdir(extra) if f.lower().endswith('.glb'))
    for clave, nombre, tri, lado, *opciones in LISTA:
        opciones = opciones[0] if opciones else {}
        if args and nombre not in args: continue
        archivo = next((f for f in archivos if clave in f), None)
        if not archivo: print('falta', clave); continue
        procesar(os.path.join(extra, archivo), os.path.join(AQUI, 'props', nombre + '.glb'), tri, lado, **opciones)
        if nombre not in SIN_CERCA:
            procesar(os.path.join(extra, archivo), os.path.join(AQUI, 'cerca', nombre + '.glb'), CERCA(tri), 512, **opciones)
    for ruta, nombre, tri, lado in MONUMENTOS:
        if args and nombre not in args: continue
        procesar(os.path.join(AQUI, 'monumentos', ruta), os.path.join(AQUI, 'props', nombre + '.glb'), tri, lado)
