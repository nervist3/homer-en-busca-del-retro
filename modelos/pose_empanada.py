# Comprueba la pose de Homer sobre la empanada voladora (empanada.js) con renders, sin abrir el juego.
# Gira los huesos igual que juego.js (cada fila de POSE, en el marco del padre en reposo) sobre la animación
# de reposo, pone la empanada bajo los pies y dibuja desde la cámara del juego y de lado.
# Uso (desde la carpeta modelos; Blender 5.3 en segundo plano, Node en el PATH):
#   blender -b --factory-startup -P pose_empanada.py -- <carpeta de salida>
import bpy, sys, os, json, math, subprocess
from mathutils import Matrix, Vector, Quaternion

AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.path.join(AQUI, 'pose_empanada')
os.makedirs(SALIDA, exist_ok=True)

# los números salen del propio juego: una sola fuente
js = "import('./empanada.js').then(m => console.log(JSON.stringify(m)))"
datos = json.loads(subprocess.run(['node', '-e', js], cwd=os.path.dirname(AQUI), capture_output=True, text=True, check=True).stdout)
POSE, COSTADO, LADEO, GROSOR, PLANTA = (datos[k] for k in ('POSE', 'COSTADO', 'LADEO', 'GROSOR', 'PLANTA'))

# del marco de three (y arriba, z hacia la cámara) al de Blender (z arriba)
def b(v): return Vector((v[0], -v[2], v[1]))
EJES = [b((1, 0, 0)), b((0, 1, 0)), b((0, 0, 1))]


def escena():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=os.path.join(AQUI, 'homer', 'homer_extra.glb'))
    arm = next(o for o in sc.objects if o.type == 'ARMATURE')
    for o in list(sc.objects):
        if o.type == 'MESH' and o.parent != arm: bpy.data.objects.remove(o)
    ad = arm.animation_data
    ad.action = bpy.data.actions['Idle']
    if hasattr(ad, 'action_slot') and ad.action.slots: ad.action_slot = ad.action.slots[0]
    bpy.ops.import_scene.gltf(filepath=os.path.join(AQUI, 'cerca', 'empanada.glb'))
    emp = next(o for o in sc.objects if o.type == 'MESH' and o.parent != arm and o.name != 'char1')
    # igual que modelo('empanada', { ancho: 2, alto: GROSOR }): apoyada en 0 y centrada
    bpy.context.view_layer.objects.active = emp
    for o in sc.objects: o.select_set(o == emp)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    d = emp.dimensions
    k = 2.0 / d.x
    emp.data.transform(Matrix.Diagonal((k, k, GROSOR / d.z, 1)))
    vs = [v.co for v in emp.data.vertices]
    c = Vector(((min(v.x for v in vs) + max(v.x for v in vs)) / 2, (min(v.y for v in vs) + max(v.y for v in vs)) / 2, min(v.z for v in vs)))
    emp.data.transform(Matrix.Translation(-c))
    piso = bpy.data.objects.new('piso', bpy.data.meshes.new('piso'))
    piso.data.from_pydata([(-6, -30, 0), (6, -30, 0), (6, 30, 0), (-6, 30, 0)], [], [(0, 1, 2, 3)])
    sc.collection.objects.link(piso)
    arm['import'] = [list(f) for f in arm.matrix_world]
    return sc, arm, emp, piso


def posar(arm, flex, ladeo, vaiven):
    """lo mismo que poseSurf + surfear() de juego.js. Devuelve el punto medio de los dedos, en el marco del modelo"""
    sc = bpy.context.scene
    arm.matrix_world = Matrix(arm['import'])
    for pb in arm.pose.bones: pb.matrix_basis = Matrix()
    ad = arm.animation_data
    ad.action = bpy.data.actions['Idle']
    if hasattr(ad, 'action_slot') and ad.action.slots: ad.action_slot = ad.action.slots[0]
    sc.frame_set(20)
    bpy.context.view_layer.update()
    mw = arm.matrix_world
    rot = lambda m: m.to_3x3().normalized().to_quaternion()
    reposo = {bn.name: rot(mw @ bn.matrix_local) for bn in arm.data.bones}
    orden = []
    def recorrer(bn):
        orden.append(bn.name)
        for h in bn.children: recorrer(h)
    for bn in arm.data.bones:
        if not bn.parent: recorrer(bn)
    # sin animación que corra: se fija la pose de reposo del cuadro y se edita encima
    poses = {pb.name: pb.matrix.copy() for pb in arm.pose.bones}
    arm.animation_data.action = None
    for pb in arm.pose.bones: pb.matrix_basis = Matrix()
    bpy.context.view_layer.update()
    # local de cada hueso respecto a su padre, tal como venía de la animación
    local = {n: (poses[arm.pose.bones[n].parent.name].inverted() @ poses[n]) if arm.pose.bones[n].parent else poses[n] for n in orden}
    nuevo = {}
    for nombre in orden:
        pb = arm.pose.bones[nombre]
        m = (nuevo[pb.parent.name] @ local[nombre]) if pb.parent else local[nombre].copy()
        filas = [p for p in POSE if p[0] == nombre]
        if filas and pb.parent:
            padre_ahora = rot(mw @ nuevo[pb.parent.name])
            gira = padre_ahora @ reposo[pb.parent.name].inverted()
            cabeza = m.to_translation()
            r = Matrix.Identity(3)
            for _, eje, base, pf, pl, pv in filas:
                ang = math.radians(base + pf * flex + pl * ladeo + pv * vaiven)
                eje_mundo = gira @ EJES[eje]
                eje_arm = (mw.to_3x3().normalized().inverted() @ eje_mundo).normalized()
                r = Matrix.Rotation(ang, 3, eje_arm) @ r
            m = Matrix.Translation(cabeza) @ r.to_4x4() @ Matrix.Translation(-cabeza) @ m
        nuevo[nombre] = m
    for nombre in orden:
        arm.pose.bones[nombre].matrix = nuevo[nombre]
        bpy.context.view_layer.update()
    return sum((mw @ arm.pose.bones[n].head for n in ('LeftToeBase', 'RightToeBase')), Vector()) / 2


def colocar(arm, emp, dedos, ladeo, alto):
    """grupo homer de juego.js: giro de costado y ladeo; el modelo mira al revés (rotation.y = PI).
    La empanada va bajo los dedos y Homer se sube o baja para que ella quede a la altura `alto`"""
    pies = Matrix.Rotation(math.pi, 4, 'Z') @ dedos  # del marco del modelo al del grupo
    planta = pies.z - PLANTA
    g = Matrix.Translation(Vector((0, 0, alto - planta))) @ Matrix.Rotation(COSTADO, 4, 'Z') @ Matrix.Rotation(ladeo * LADEO, 4, 'Y')
    arm.matrix_world = g @ Matrix.Rotation(math.pi, 4, 'Z') @ Matrix(arm['import'])
    emp.matrix_world = g @ Matrix.Translation(Vector((pies.x, pies.y, planta - GROSOR)))


def camara(sc, donde, mira, ancho, alto, fov=64):
    cam = bpy.data.objects.get('cam') or bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    if cam.name not in sc.collection.objects: sc.collection.objects.link(cam)
    cam.location = donde
    cam.rotation_euler = (mira - donde).to_track_quat('-Z', 'Y').to_euler()
    cam.data.sensor_fit = 'VERTICAL'
    cam.data.angle_y = math.radians(fov)
    sc.camera = cam
    sc.render.resolution_x, sc.render.resolution_y = ancho, alto


def dibujar(sc, nombre, silueta=False):
    sc.render.engine = 'BLENDER_WORKBENCH'
    s = sc.display.shading
    s.light = 'FLAT' if silueta else 'STUDIO'
    s.color_type = 'SINGLE' if silueta else 'TEXTURE'
    s.single_color = (0.05, 0.05, 0.05)
    s.background_type = 'VIEWPORT'
    s.background_color = (0.85, 0.9, 1.0)
    s.show_object_outline = not silueta
    sc.render.film_transparent = False
    sc.render.filepath = os.path.join(SALIDA, nombre + '.png')
    bpy.ops.render.render(write_still=True)


sc, arm, emp, piso = escena()
VUELO = 3.5 + GROSOR  # plantas en vuelo: ALTURA_VUELO + grosor de la empanada
# cámara del juego en vuelo: sube con Homer (alturaCamara) y mira fija hacia abajo
cam_juego = b((0, 3.8 + 0.45 * 3.5, 6.2))
mira_juego = cam_juego + b((0, -2.6, -12.2))
casos = [('neutra', 0, 0, 0), ('curva_derecha', 0, 1, 0.6), ('agachado', 0.5, 0, -1), ('montar', 1.2, 0, 0)]
for nombre, flex, ladeo, vaiven in casos:
    colocar(arm, emp, posar(arm, flex, ladeo, vaiven), ladeo, VUELO)
    piso.hide_render = False
    camara(sc, cam_juego, mira_juego, 390, 844)
    dibujar(sc, f'{nombre}_celular')
    piso.hide_render = True
    dibujar(sc, f'{nombre}_silueta', silueta=True)
    centro = b((0, VUELO + 0.6, 0))
    camara(sc, b((0, VUELO + 1.0, 3.2)), centro, 600, 600, 50)
    dibujar(sc, f'{nombre}_atras')
    # de perfil: perpendicular a hacia donde mira Homer
    camara(sc, centro + Vector((math.cos(COSTADO) * 4, math.sin(COSTADO) * 4, 0.3)), centro, 600, 600, 50)
    dibujar(sc, f'{nombre}_perfil')
    dibujar(sc, f'{nombre}_perfil_silueta', silueta=True)
    # de frente y en diagonal, para ver la cara y las rodillas
    camara(sc, centro + Vector((math.cos(COSTADO + 2.1) * 4, math.sin(COSTADO + 2.1) * 4, 0.8)), centro, 600, 600, 50)
    dibujar(sc, f'{nombre}_frente')
    # plantas: deben quedar sobre la empanada (z de Blender = alto)
    dg = bpy.context.evaluated_depsgraph_get()
    malla = next(o for o in sc.objects if o.type == 'MESH' and o.parent == arm).evaluated_get(dg)
    zs = [(malla.matrix_world @ v.co).z for v in malla.data.vertices]
    print('MEDIDA', nombre, 'planta mas baja', round(min(zs) - VUELO, 3), 'cabeza', round(max(zs) - VUELO, 3))
