# Corrige los pesos (weight painting) de Homer y Bana sin regenerarlos ni pasar por Blender.
# Por qué: el auto-rig de Meshy dejó el borde de la camiseta/chaqueta (y hasta el estampado) pegado al muslo,
# los codos con algo de muslo y el pecho con algo de brazo. En cuclillas, al deslizar o al rodar la prenda
# se iba con las piernas (cuelga como un saco y aplasta el estampado), y con los brazos arriba arrastraba el pecho.
# Qué hace: a cada hueso de brazo (Arm, ForeArm, Hand) y de muslo (UpLeg) le quita influencia sobre los vértices
# que quedan lejos de su "cápsula" (el segmento del hueso con su grosor medido en la propia malla), pasa ese peso
# al tronco (salvo en vértices que son solo de brazos o solo de piernas, como dedos o entrepierna) y suaviza la
# zona tocada. Malla, texturas,
# esqueleto y animaciones quedan igual: solo se reescriben JOINTS_0/WEIGHTS_0 dentro del mismo GLB (mismos bytes
# en todo lo demás, y vértices duplicados en la misma posición con los mismos pesos, para no abrir costuras).
# Uso (Python con numpy, desde la carpeta modelos). No es idempotente: solo acepta los originales de Meshy
# (huella en ORIGINALES); para otro modelo, añadir --forzar.
#   python repesar.py homer/homer_correr.glb homer/homer_correr.glb
#   python repesar.py bana/bana_correr.glb   bana/bana_correr.glb
import hashlib, json, struct, sys
import numpy as np

# cuánto se aleja un vértice de la cápsula del hueso, en grosores: hasta A conserva todo, desde C nada
A, C = 1.4, 2.3
SUAVIZAR = 4  # pasadas de suavizado en la zona cambiada
VER = False
# sha256 de los GLB tal como salieron de Meshy (commit 76dfc8d)
ORIGINALES = {'677fc192f4897239d224e4214415aa8d9260081594fa00ec44b71c33830cba7d': 'homer_correr',
              'e2c65af13d21df8445f8f316741f223d903b9d442c9e560b07c83c527708447a': 'bana_correr'}

NOMBRES = ['Hips', 'Spine02', 'Spine01', 'Spine', 'neck', 'Head', 'head_end', 'headfront', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand',
           'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase']


def leer(ruta):
    b = bytearray(open(ruta, 'rb').read())
    largo = struct.unpack_from('<I', b, 12)[0]
    j = json.loads(b[20:20 + largo])
    inicio = 20 + largo + 8  # datos del bloque BIN

    def vista(i):
        a = j['accessors'][i]
        bv = j['bufferViews'][a['bufferView']]
        assert 'byteStride' not in bv, 'atributos intercalados: no previsto'
        tipo = {5126: np.float32, 5121: np.uint8, 5123: np.uint16, 5125: np.uint32}[a['componentType']]
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
        desde = inicio + bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        return desde, np.frombuffer(bytes(b[desde:desde + a['count'] * n * np.dtype(tipo).itemsize]), tipo).reshape(a['count'], n)
    return b, j, vista


def suave(x, a, c):
    t = np.clip((x - a) / (c - a), 0, 1)
    return t * t * (3 - 2 * t)


def distancia_segmento(P, a, b):
    ab = b - a
    t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(P - (a + t[:, None] * ab), axis=1), t


def repesar(P, J, W, tri, ibm, nombres, informe=print):
    i = {n: k for k, n in enumerate(nombres)}
    nh = len(nombres)
    pos_hueso = np.array([np.linalg.inv(m)[:3, 3] for m in ibm])
    # soldar: los duplicados de una misma posición (costuras de UV) se tratan como un solo vértice
    _, uno, ids = np.unique(P.round(5), axis=0, return_index=True, return_inverse=True)
    ids = ids.ravel()
    n = len(uno)
    Q = P[uno]
    D = np.zeros((len(P), nh))
    np.add.at(D, (np.repeat(np.arange(len(P)), 4), J.ravel()), W.ravel())
    Dw = np.zeros((n, nh))
    np.add.at(Dw, ids, D)
    Dw /= np.bincount(ids, minlength=n)[:, None]
    antes = Dw.copy()
    T = ids[tri]
    va = np.concatenate([T[:, 0], T[:, 1], T[:, 2], T[:, 1], T[:, 2], T[:, 0]])
    vb = np.concatenate([T[:, 1], T[:, 2], T[:, 0], T[:, 0], T[:, 1], T[:, 2]])

    # segmentos de hueso (cabeza -> hijo) y grosor medido en la malla
    def punta(n):
        hijos = {'Hips': 'Spine02', 'Spine02': 'Spine01', 'Spine01': 'Spine', 'Spine': 'neck', 'neck': 'Head', 'Head': 'head_end'}
        for lado in ('Left', 'Right'):
            hijos.update({lado + 'Shoulder': lado + 'Arm', lado + 'Arm': lado + 'ForeArm', lado + 'ForeArm': lado + 'Hand',
                          lado + 'UpLeg': lado + 'Leg', lado + 'Leg': lado + 'Foot', lado + 'Foot': lado + 'ToeBase'})
        if n in hijos: return pos_hueso[i[hijos[n]]]
        if n.endswith('Hand'):  # la mano no tiene hijo: se alarga en la dirección del antebrazo
            d = pos_hueso[i[n]] - pos_hueso[i[n.replace('Hand', 'ForeArm')]]
            return pos_hueso[i[n]] + d / np.linalg.norm(d) * 0.25
        return None
    huesos = [n for n in nombres if punta(n) is not None]
    razon = np.full((n, nh), np.inf)  # distancia a la cápsula, en grosores del hueso
    metros = np.full((n, nh), np.inf)  # distancia al segmento, sin más
    for nb in huesos:
        d, t = distancia_segmento(Q, pos_hueso[i[nb]], punta(nb))
        propios = (Dw[:, i[nb]] > 0.8) & (t > 0.3) & (t < 0.9)
        if propios.sum() < 8: propios = Dw[:, i[nb]] > 0.5
        grosor = np.median(d[propios]) if propios.any() else 0.08
        if VER: informe(f'    {nb}: grosor {grosor:.3f} ({propios.sum()} vértices)')
        razon[:, i[nb]] = d / max(grosor, 0.02)
        metros[:, i[nb]] = d

    grupo = {}  # extremidad a la que pertenece cada hueso
    for lado in ('Left', 'Right'):
        for s in ('Arm', 'ForeArm', 'Hand'): grupo[i[lado + s]] = 'brazo' + lado
        for s in ('UpLeg', 'Leg', 'Foot', 'ToeBase'): grupo[i[lado + s]] = 'pierna' + lado
    tronco = [i[n] for n in ('Hips', 'Spine02', 'Spine01', 'Spine', 'neck', 'LeftShoulder', 'RightShoulder')]
    objetivo = [i[l + s] for l in ('Left', 'Right') for s in ('Arm', 'ForeArm', 'Hand', 'UpLeg')]
    quitado = np.zeros(n)
    for k in objetivo:
        # se mide contra toda la extremidad (brazo entero, pierna entera): los dedos o la rodilla no pierden nada
        cadena = [h for h, g in grupo.items() if g == grupo[k]]
        conserva = 1 - suave(razon[:, cadena].min(1), A, C)
        # un vértice que es solo de brazos (dedos) o solo de piernas (muslo, entrepierna) no tiene a dónde pasar el peso
        mismas = [h for h, g in grupo.items() if g[:5] == grupo[k][:5]]
        conserva = np.maximum(conserva, suave(antes[:, mismas].sum(1), 0.9, 1.0))
        quitado += Dw[:, k] * (1 - conserva)
        Dw[:, k] *= conserva
    # lo quitado va al tronco: repartido como ya lo tenía o, si no tenía, al hueso del tronco más cercano
    tr = Dw[:, tronco]
    suma = tr.sum(1)
    reparto = np.where(suma[:, None] > 0.05, tr / np.maximum(suma, 1e-9)[:, None], 0)
    sin = suma <= 0.05
    reparto[sin, np.argmin(metros[sin][:, tronco], axis=1)] = 1
    Dw[:, tronco] += reparto * quitado[:, None]

    # suavizado solo en lo que cambió y dos anillos alrededor, con el resto fijo
    zona = np.abs(Dw - antes).max(1) > 1e-3
    for _ in range(2):
        z = zona.copy(); z[vb[zona[va]]] = True; zona = z
    grado = np.bincount(va, minlength=n)
    for _ in range(SUAVIZAR):
        media = np.zeros_like(Dw)
        np.add.at(media, va, Dw[vb])
        media /= np.maximum(grado, 1)[:, None]
        Dw[zona] = 0.5 * Dw[zona] + 0.5 * media[zona]

    brazos = [k for k, g in grupo.items() if g.startswith('brazo')]
    piernas = [k for k, g in grupo.items() if g.startswith('pierna')]

    # máximo 4 por vértice, normalizados
    orden = np.argsort(-Dw, axis=1)[:, :4]
    pesos = np.take_along_axis(Dw, orden, 1)
    pesos[pesos < 1e-4] = 0
    pesos /= pesos.sum(1, keepdims=True)
    orden[pesos == 0] = 0
    J2, W2 = orden[ids].astype(np.uint8), pesos[ids].astype(np.float32)

    def mezclas(M):
        z = lambda ks: M[:, ks].sum(1) > 0.15
        return {'brazo+pierna': int((z(brazos) & z(piernas)).sum()), 'tronco+muslo': int((z(tronco) & z([i['LeftUpLeg'], i['RightUpLeg']])).sum())}
    Dn = np.zeros((n, nh)); np.put_along_axis(Dn, orden, pesos, 1)
    informe(f'  vértices soldados {n}, cambiados {int((np.abs(Dn - antes).max(1) > 0.02).sum())}; mezclas antes {mezclas(antes)} después {mezclas(Dn)}')
    return J2, W2


def main(entrada, salida, forzar=False):
    b, j, vista = leer(entrada)
    prim = j['meshes'][0]['primitives'][0]
    at = prim['attributes']
    nombres = [j['nodes'][k]['name'] for k in j['skins'][0]['joints']]
    assert nombres == NOMBRES, f'esqueleto distinto al esperado: {nombres}'
    _, P = vista(at['POSITION'])
    dj, J = vista(at['JOINTS_0'])
    dw, W = vista(at['WEIGHTS_0'])
    _, tri = vista(prim['indices'])
    _, ibm = vista(j['skins'][0]['inverseBindMatrices'])
    assert J.dtype == np.uint8 and W.dtype == np.float32, 'formato de pesos no previsto'
    if hashlib.sha256(b).hexdigest() not in ORIGINALES and not forzar:
        sys.exit(f'{entrada}: no es un original conocido (¿ya corregido?). Parte del de git o usa --forzar')
    print(entrada)
    J2, W2 = repesar(P, J, W, tri.ravel().reshape(-1, 3), ibm.reshape(-1, 4, 4).transpose(0, 2, 1), nombres)
    nuevo = bytearray(b)
    nuevo[dj:dj + J2.nbytes] = J2.tobytes()
    nuevo[dw:dw + W2.nbytes] = W2.tobytes()
    # comprobaciones: mismo tamaño, nada más cambió, pesos válidos, costuras cerradas
    assert len(nuevo) == len(b)
    fuera = np.ones(len(b), bool); fuera[dj:dj + J2.nbytes] = False; fuera[dw:dw + W2.nbytes] = False
    assert (np.frombuffer(bytes(nuevo), np.uint8)[fuera] == np.frombuffer(bytes(b), np.uint8)[fuera]).all()
    assert np.allclose(W2.sum(1), 1, atol=1e-5) and (W2 >= 0).all() and J2.max() < len(nombres)
    _, ids = np.unique(P.round(5), axis=0, return_inverse=True)
    for k in range(4):
        assert (J2[:, k] == J2[np.unique(ids.ravel(), return_index=True)[1][ids.ravel()], k]).all()
    open(salida, 'wb').write(nuevo)
    print('  escrito', salida)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    args = [a for a in sys.argv[1:] if a != '--forzar']
    if len(args) != 2: sys.exit('uso: python repesar.py <entrada.glb> <salida.glb> [--forzar]')
    main(args[0], args[1], '--forzar' in sys.argv)
