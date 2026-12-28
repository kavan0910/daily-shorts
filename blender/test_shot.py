import bpy,math,random,sys,time
from mathutils import Vector
L='/Users/kavanbrahmbhatt/code/daily-shorts/blender/assets/'
a=sys.argv[sys.argv.index('--')+1:]; ENG,OUT,PCT,FR=a[0],a[1],int(a[2]),[int(x) for x in a[3].split(',')]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; C=sc.collection; random.seed(4)
def nd(m,t,**k):
    n=m.node_tree.nodes.new(t)
    for a,b in k.items(): setattr(n,a,b)
    return n
def mat(name,col,rough=.6,metal=0,bump=0,scale=4,var=.25):
    m=bpy.data.materials.new(name); m.use_nodes=True; N=m.node_tree; p=N.nodes['Principled BSDF']; p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    tc=nd(m,'ShaderNodeTexCoord'); no=nd(m,'ShaderNodeTexNoise'); no.inputs['Scale'].default_value=scale; no.inputs['Detail'].default_value=10; N.links.new(tc.outputs['Object'],no.inputs['Vector'])
    oi=nd(m,'ShaderNodeObjectInfo'); mx=nd(m,'ShaderNodeHueSaturation'); mx.inputs['Color'].default_value=(*col,1); ma=nd(m,'ShaderNodeMath',operation='MULTIPLY_ADD'); ad=nd(m,'ShaderNodeMath',operation='ADD'); N.links.new(no.outputs['Fac'],ad.inputs[0]); N.links.new(oi.outputs['Random'],ad.inputs[1])
    ma.inputs[1].default_value=var*1.6; ma.inputs[2].default_value=1-var*1.6; N.links.new(ad.outputs[0],ma.inputs[0]); N.links.new(ma.outputs[0],mx.inputs['Value']); N.links.new(mx.outputs[0],p.inputs['Base Color'])
    if bump: b=nd(m,'ShaderNodeBump'); b.inputs['Strength'].default_value=bump; b.inputs['Distance'].default_value=.06; n2=nd(m,'ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=scale*5; n2.inputs['Detail'].default_value=12; N.links.new(tc.outputs['Object'],n2.inputs['Vector']); N.links.new(n2.outputs['Fac'],b.inputs['Height']); N.links.new(b.outputs[0],p.inputs['Normal'])
    return m
def mesh(name,v,f,m,smooth=False):
    me=bpy.data.meshes.new(name); me.from_pydata(v,[],f); me.materials.append(m); o=bpy.data.objects.new(name,me); C.objects.link(o)
    if smooth: me.shade_smooth()
    return o
def lathe(name,prof,m,n=64,smooth=True):
    v=[(r*math.cos(t*2*math.pi/n),r*math.sin(t*2*math.pi/n),z) for r,z in prof for t in range(n)]; f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(prof)-1) for j in range(n)]; return mesh(name,v,f,m,smooth)
def asset(f,want,loc,rot,s):
    with bpy.data.libraries.load(L+f) as (x,y): y.objects=[o for o in x.objects if any(o==w or o.startswith(w) for w in want)]
    out=[]
    for o in y.objects:
        C.objects.link(o); out.append(o)
        if o.parent is None: 
            e=bpy.data.objects.new('e',None); C.objects.link(e); e.location=loc; e.rotation_euler=rot; e.scale=(s,)*3; o.parent=e
    return out
# sky
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; N=w.node_tree; bg=N.nodes.get('Background') or N.nodes.new('ShaderNodeBackground'); en=N.nodes.new('ShaderNodeTexEnvironment'); en.image=bpy.data.images.load(L+'h/table_mountain_2_puresky.hdr' if 0 else L+'h/kloofendal_overcast_puresky.hdr'); mp=N.nodes.new('ShaderNodeMapping'); tc=N.nodes.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value[2]=1.2
N.links.new(tc.outputs['Generated'],mp.inputs[0]); N.links.new(mp.outputs[0],en.inputs[0]); N.links.new(en.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.30; tn=N.nodes.new('ShaderNodeMix'); tn.data_type='RGBA'; tn.blend_type='MULTIPLY'; tn.inputs[0].default_value=1; tn.inputs[7].default_value=(.62,.8,1.05,1); N.links.new(en.outputs[0],tn.inputs[6]); N.links.new(tn.outputs[2],bg.inputs[0])
sun=bpy.data.lights.new('s','SUN'); sun.energy=3.2; sun.angle=.03; sun.color=(1,.66,.38); so=bpy.data.objects.new('s',sun); C.objects.link(so); so.rotation_euler=(math.radians(74),0,math.radians(62))
# sea
wm=bpy.data.materials.new('sea'); wm.use_nodes=True; N=wm.node_tree; p=N.nodes['Principled BSDF']; p.inputs['Base Color'].default_value=(.004,.045,.055,1); p.inputs['Roughness'].default_value=.07; p.inputs['IOR'].default_value=1.33
fo=nd(wm,'ShaderNodeAttribute',attribute_name='foam'); rp=nd(wm,'ShaderNodeValToRGB'); rp.color_ramp.elements[0].position=.12; rp.color_ramp.elements[1].position=.75; geo=nd(wm,'ShaderNodeNewGeometry'); fn=nd(wm,'ShaderNodeTexNoise'); fn.inputs['Scale'].default_value=1.6; fn.inputs['Detail'].default_value=12; N.links.new(geo.outputs['Position'],fn.inputs['Vector'])
mu=nd(wm,'ShaderNodeMath',operation='MULTIPLY'); mu2=nd(wm,'ShaderNodeMath',operation='MULTIPLY'); mu2.inputs[1].default_value=2.1; N.links.new(fo.outputs['Fac'],mu.inputs[0]); N.links.new(fn.outputs['Fac'],mu.inputs[1]); N.links.new(mu.outputs[0],mu2.inputs[0]); N.links.new(mu2.outputs[0],rp.inputs[0])
fd=nd(wm,'ShaderNodeBsdfDiffuse'); fd.inputs[0].default_value=(.78,.84,.86,1); mixs=nd(wm,'ShaderNodeMixShader'); N.links.new(rp.outputs[0],mixs.inputs[0]); N.links.new(p.outputs[0],mixs.inputs[1]); N.links.new(fd.outputs[0],mixs.inputs[2]); N.links.new(mixs.outputs[0],N.nodes['Material Output'].inputs[0])
b=nd(wm,'ShaderNodeBump'); b.inputs['Strength'].default_value=.25; b.inputs['Distance'].default_value=.05; rn=nd(wm,'ShaderNodeTexNoise'); rn.inputs['Scale'].default_value=2.8; rn.inputs['Detail'].default_value=8; N.links.new(geo.outputs['Position'],rn.inputs['Vector']); N.links.new(rn.outputs['Fac'],b.inputs['Height']); N.links.new(b.outputs[0],p.inputs['Normal'])
sea=mesh('sea',[(0,0,0)],[],wm); o=sea.modifiers.new('o','OCEAN'); o.geometry_mode='GENERATE'; o.repeat_x=o.repeat_y=5; o.spatial_size=90; o.resolution=o.viewport_resolution=16; o.wave_scale=3.9; o.choppiness=1.25; o.wind_velocity=17; o.wave_alignment=.35; o.wave_direction=2.4; o.use_foam=True; o.foam_layer_name='foam'; o.foam_coverage=.12; o.use_normals=False
sea.location=(-225,-225,0)
for f in (1,240): o.time=f/24*1.0+3; o.keyframe_insert('time',frame=f)
fc=sea.animation_data.action
# rock
RK=[]
for loc,rot,k in (((0,0,-2.5),(0,0,.4),6.6),((-1,-2.5,-2.7),(0,0,3.3),6.0),((-6.5,-2,-2.2),(0,.1,2.1),3.4),((6.5,-3.5,-2.3),(.1,0,4.0),3.3),((1.5,-7,-2.3),(0,0,5.2),3.0),((-3,6,-2.0),(0,0,1.2),3.6),((12,-12,-1.5),(0,0,2.8),2.2)):
    RK+=asset('m/coast_rocks_05/coast_rocks_05.blend',['coast_rocks_05_LOD2'],loc,rot,k)
wet=RK[0].active_material; 
for q in wet.node_tree.nodes:
    if q.type=='BSDF_PRINCIPLED':
        for l in list(q.inputs['Roughness'].links): wet.node_tree.links.remove(l)
        q.inputs['Roughness'].default_value=.32
# breaking wave
dm=bpy.data.materials.new('drop'); dm.use_nodes=True; q=dm.node_tree.nodes['Principled BSDF']; q.inputs['Base Color'].default_value=(.86,.92,.95,1); q.inputs['Roughness'].default_value=.4; q.inputs['Emission Color'].default_value=(.8,.9,1,1); q.inputs['Emission Strength'].default_value=.06
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1,location=(0,0,-60)); drop=bpy.context.object; drop.data.materials.append(dm)
pm=bpy.data.materials.new('mist'); pm.use_nodes=True; N=pm.node_tree; pm.surface_render_method='BLENDED'; di=nd(pm,'ShaderNodeBsdfDiffuse'); di.inputs[0].default_value=(.85,.9,.95,1); tr=nd(pm,'ShaderNodeBsdfTransparent'); lw=nd(pm,'ShaderNodeLayerWeight'); lw.inputs[0].default_value=.5; iv=nd(pm,'ShaderNodeMath',operation='SUBTRACT'); iv.inputs[0].default_value=1; pw=nd(pm,'ShaderNodeMath',operation='POWER'); pw.inputs[1].default_value=2.2; ml=nd(pm,'ShaderNodeMath',operation='MULTIPLY'); ml.inputs[1].default_value=.13; ms=nd(pm,'ShaderNodeMixShader')
N.links.new(lw.outputs['Facing'],iv.inputs[1]); N.links.new(iv.outputs[0],pw.inputs[0]); N.links.new(pw.outputs[0],ml.inputs[0]); N.links.new(ml.outputs[0],ms.inputs[0]); N.links.new(tr.outputs[0],ms.inputs[1]); N.links.new(di.outputs[0],ms.inputs[2]); N.links.new(ms.outputs[0],N.nodes['Material Output'].inputs[0])
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3,radius=1,location=(0,0,-60)); puff=bpy.context.object; puff.data.materials.append(pm); puff.data.shade_smooth(); puff.visible_shadow=False
def burst(at,start,n,up,spread,wide):
    v=[(at[0]+wide*(random.random()-.5)*2*math.cos(at[3])-0*math.sin(at[3]),at[1]+wide*(random.random()-.5)*2*math.sin(at[3]),at[2]+random.random()*.6) for _ in range(400)]
    e=mesh('em',v,[(i,i+1,i+2) for i in range(0,399,3)],dm); e.show_instancer_for_render=False
    m=e.modifiers.new('p','PARTICLE_SYSTEM'); st=e.particle_systems[0].settings; st.count=n; st.frame_start=start; st.frame_end=start+13; st.lifetime=80; st.emit_from='VERT'; st.normal_factor=0; st.object_align_factor=(spread[0],spread[1],up); st.factor_random=up*.42; st.render_type='OBJECT'; st.instance_object=drop; st.particle_size=.027; st.size_random=.9; st.drag_factor=.05
    e.modifiers.new('m','PARTICLE_SYSTEM'); t=e.particle_systems[1].settings; t.count=n//130; t.frame_start=start; t.frame_end=start+12; t.lifetime=46; t.lifetime_random=.4; t.emit_from='VERT'; t.normal_factor=0; t.object_align_factor=(spread[0]*.8,spread[1]*.8,up*.72); t.factor_random=up*.3; t.render_type='OBJECT'; t.instance_object=puff; t.particle_size=1.25; t.size_random=.6; t.drag_factor=.07
burst((-3.5,-9.5,.2,.15),14,70000,12,(-1,1.2),5.5); burst((8,-8,.2,.5),40,45000,9.5,(1,.8),4); burst((-9,-4,.2,1.2),66,45000,10,(-.8,.6),4)
# tower of separate stones
g=mat('granite',(.56,.52,.46),.8,0,.5,3,.22); H=19; z=1.5; k=0
R=lambda h:2.35+2.3*math.exp(-h/3.6)
while z<H:
    h=.62; n=18; 
    for i in range(n):
        a0=(i+(k%2)*.5)*2*math.pi/n+.004; a1=a0+2*math.pi/n-.008; v=[]
        for zz in (z+.008,z+h-.008):
            r=R(zz-1.5)
            for q in range(5): t=a0+(a1-a0)*q/4; v.append((r*math.cos(t),r*math.sin(t),zz))
            for q in range(4,-1,-1): t=a0+(a1-a0)*q/4; v.append(((r-.9)*math.cos(t),(r-.9)*math.sin(t),zz))
        f=[tuple(range(9,-1,-1)),tuple(range(10,20))]+[(j,(j+1)%10,10+(j+1)%10,10+j) for j in range(10)]
        s=mesh('stone',v,f,g); bv=s.modifiers.new('b','BEVEL'); bv.width=.035; bv.segments=2; bv.limit_method='ANGLE'
    z+=h; k+=1
ir=mat('iron',(.03,.03,.035),.45,.8,.1,8,.1); red=mat('red',(.42,.03,.02),.45,.2,.15,6,.2); T=z
lathe('gal',[(2.2,T),(3.3,T+.25),(3.3,T+.5),(0,T+.5)],g)
for i in range(20):
    t=i*2*math.pi/20; lathe('post',[(.035,T+.5),(.035,T+1.5)],ir,8).location=(3.15*math.cos(t),3.15*math.sin(t),0)
for zz in (T+1.0,T+1.5):
    bpy.ops.mesh.primitive_torus_add(major_radius=3.15,minor_radius=.04,location=(0,0,zz)); bpy.context.object.data.materials.append(ir)
gl=bpy.data.materials.new('glass'); gl.use_nodes=True; q=gl.node_tree.nodes['Principled BSDF']; q.inputs['Roughness'].default_value=.02; q.inputs['Alpha'].default_value=.18; q.inputs['Base Color'].default_value=(.8,.9,.9,1)
lathe('glass',[(1.65,T+.5),(1.65,T+3)],gl)
for i in range(10):
    t=i*2*math.pi/10; lathe('bar',[(.06,T+.5),(.06,T+3)],ir,8).location=(1.68*math.cos(t),1.68*math.sin(t),0)
lathe('roof',[(1.95,T+2.95),(1.9,T+3.1),(1.3,T+3.9),(.3,T+4.4),(.3,T+4.7),(.0,T+4.9)],red)
em=bpy.data.materials.new('lamp'); em.use_nodes=True; q=em.node_tree.nodes['Principled BSDF']; q.inputs['Emission Color'].default_value=(1,.62,.22,1); q.inputs['Emission Strength'].default_value=40
lathe('lamp',[(0,T+1.1),(.45,T+1.4),(.45,T+2.1),(0,T+2.4)],em); pl=bpy.data.lights.new('p','POINT'); pl.energy=2500; pl.color=(1,.6,.25); po=bpy.data.objects.new('p',pl); po.location=(0,0,T+1.8); C.objects.link(po)
asset('m/dutch_ship_medium/dutch_ship_medium.blend',['dutch_ship_medium_hull','dutch_ship_medium_sails','dutch_ship_medium_rigging'],(-19,30,-.4),(.05,.14,.8),1.25)
# camera
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); C.objects.link(co); sc.camera=co; cam.lens=26; cam.clip_end=2000
def look(f,p,t): co.location=p; co.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler(); co.keyframe_insert('location',frame=f); co.keyframe_insert('rotation_euler',frame=f)
look(1,(11,-34,2.9),(-1,0,8.2)); look(110,(1,-19.5,3.6),(-.5,0,9.6))
r=sc.render; r.engine=ENG; r.resolution_x=1080; r.resolution_y=1920; r.resolution_percentage=PCT; r.fps=30; r.image_settings.file_format='JPEG'; r.image_settings.quality=94; r.use_motion_blur=True; r.motion_blur_shutter=.5
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.45
if ENG=='CYCLES':
    P=bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type='METAL'; P.get_devices()
    for d in P.devices: d.use=d.type=='METAL'
    c=sc.cycles; c.device='GPU'; c.samples=24; c.use_adaptive_sampling=True; c.adaptive_threshold=.05; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.denoising_use_gpu=True; c.max_bounces=5; c.caustics_reflective=c.caustics_refractive=False; r.use_persistent_data=True
else:
    e=sc.eevee; e.taa_render_samples=16; e.use_raytracing=True; e.use_shadows=True
if len(a)>4:
    r.image_settings.quality=95; sc.frame_start,sc.frame_end=FR[0],FR[1]
    t0=time.time(); r.filepath=OUT+'_'; bpy.ops.render.render(animation=True); print('TIME clip',round(time.time()-t0,1)); sys.exit()
bpy.ops.ptcache.bake_all(bake=True)
for f in FR:
    t0=time.time(); sc.frame_set(f); r.filepath=f'{OUT}_{f}.jpg'; bpy.ops.render.render(write_still=True); print('TIME',ENG,PCT,f,round(time.time()-t0,1),flush=True)
