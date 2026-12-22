"""Downloads the free textures and models the game uses (Poly Haven, CC0) into game/assets."""
import json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
OUT = sys.argv[1]
TEX = {  # name in game: (Poly Haven id, size)
 'floor_wood': ('dark_wooden_planks', '2k'), 'timber': ('medieval_wood', '1k'), 'lacquer': ('wood_peeling_paint_weathered', '2k'), 'courtyard': ('monastery_stone_floor', '2k'),
 'plaster': ('plastered_wall_04', '1k'), 'redwall': ('red_plaster_weathered', '2k'), 'cliff': ('rock_wall_08', '2k'), 'moss': ('mossy_cobblestone', '1k'), 'linen': ('rough_linen', '1k'),
 'metal': ('green_metal_rust', '1k'), 'ground': ('forrest_ground_01', '1k'), 'slate': ('grey_roof_tiles_02', '1k'), 'bark': ('chinese_cedar_bark', '1k'), 'stone': ('rock_boulder_dry', '1k'), 'old_planks': ('weathered_planks', '1k'), 'cliffside': ('cliff_side', '1k'), 'leaves': ('winter_leaves', '1k'), 'beam': ('wood_table_worn', '1k')}
MOD = {'dead_trunk': ('dead_tree_trunk_02', '1k'), 'roots': ('root_cluster_01', '1k'), 'roots2': ('pine_roots', '1k'), 'boulder': ('boulder_01', '1k'), 'rock7': ('rock_07', '1k'), 'rock9': ('rock_09', '1k'), 'candlestick': ('wooden_candlestick', '1k'), 'branches': ('dry_branches_medium_01', '1k'), 'stump': ('tree_stump_01', '1k'), 'table': ('chinese_tea_table', '1k'), 'cliffrock': ('namaqualand_cliff_02', '1k'), 'screen': ('chinese_screen_panels', '1k'), 'stool': ('chinese_stool', '1k')}
def get(u): return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=90).read()
def save(u, p):
    if not os.path.exists(p): os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(get(u))
def tex(a):
    n, (i, r) = a; f = json.loads(get('https://api.polyhaven.com/files/' + i)); got = []
    for k, s in (('Diffuse', 'c'), ('nor_gl', 'n'), ('arm', 'a')):
        if k in f: save(f[k][r]['jpg']['url'], f'{OUT}/tex/{n}_{s}.jpg'); got.append(s)
    return n, got
def mod(a):
    n, (i, r) = a; f = json.loads(get('https://api.polyhaven.com/files/' + i))['gltf'][r]['gltf']; d = f'{OUT}/raw/{n}'; save(f['url'], f'{d}/{n}.gltf')
    for k, v in f['include'].items(): save(v['url'], f'{d}/{k}')
    return n, len(f['include'])
if __name__ == '__main__':
    with ThreadPoolExecutor(8) as ex:
        for r in list(ex.map(tex, TEX.items())) + list(ex.map(mod, MOD.items())): print(*r, end=' ; ')
