"""Downloads the free public-domain (CC0) Poly Haven files the Blender scenes use. Files already here are kept."""
import json,os,subprocess,concurrent.futures as cf
def api(a): return json.loads(subprocess.run(['curl','-s','-A','Mozilla/5.0 asset-fetch',f'https://api.polyhaven.com/files/{a}'],capture_output=True,text=True).stdout)
def dl(x):
    u,p=x; os.makedirs(os.path.dirname(p),exist_ok=True)
    if not os.path.exists(p): subprocess.run(['curl','-sSL','-A','Mozilla/5.0 asset-fetch','--max-time','70','-o',p,u])
    return p,os.path.getsize(p)//1024
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'assets'))
MODELS={'coast_rocks_05':'2k','coast_land_rocks_03':'2k','dutch_ship_medium':'2k','ship_pinnace':'2k','sledgehammer_01':'1k','brass_candleholders':'1k','island_tree_02':'1k','wooden_lantern_01':'1k','tree_small_02':'1k','grass_bermuda_01':'1k','grass_medium_02':'1k','shrub_02':'1k','shrub_03':'1k','shrub_04':'1k','flower_heliophila':'1k','planter_pot_clay':'1k','pot_enamel_01':'1k','wooden_bowl_01':'1k','lemon':'1k','wooden_bucket_01':'1k'}
TEX=('cobblestone_floor_08','white_plaster_rough_01','roof_slates_02','plaster_stone_wall_01','bark_brown_02','weathered_planks','rough_wood','rock_face_03','rock_pitted_mossy','aerial_grass_rock','granite_wall','red_brick_03','mixed_brick_wall','sparse_grass','leafy_grass','old_sandstone_02','large_sandstone_blocks_01','marble_rock_01','wood_planks','brick_wall_006','mossy_sandstone')
SKIES=('kloofendal_overcast_puresky','qwantani_dusk_2_puresky','qwantani_night_puresky','kloofendal_48d_partly_cloudy_puresky','qwantani_sunrise_puresky','kloofendal_43d_clear_puresky','qwantani_mid_morning_puresky')
jobs=[]
for m,q in MODELS.items():
    b=api(m)['blend'][q]['blend']; jobs.append((b['url'],f'm/{m}/{m}.blend')); jobs+=[(v['url'],f'm/{m}/{k}') for k,v in b.get('include',{}).items()]
for t in TEX:
    f=api(t)
    for k in ('Diffuse','Rough','Displacement'): jobs.append((f[k]['2k']['jpg']['url'],f't/{t}/{k}.jpg'))
jobs+=[(api(h)['hdri']['4k']['hdr']['url'],f'h/{h}.hdr') for h in SKIES]
with cf.ThreadPoolExecutor(6) as e: r=list(e.map(dl,jobs))
bad=[x for x in r if x[1]<2]; print(len(r),'files',sum(x[1] for x in r)//1024,'MB','BAD' if bad else 'ok',bad)
