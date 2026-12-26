# Shared Blender setup: load a Rocketbox person, give them good materials, a walk and studio light.
import bpy,glob,math
from mathutils import Vector
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=40; s.cycles.use_denoising=True
    s.cycles.max_bounces=6; s.cycles.transparent_max_bounces=16; s.render.film_transparent=True
    s.view_settings.view_transform='Standard'; s.view_settings.exposure=-.5; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,.95,.97,1); w.node_tree.nodes['Background'].inputs[1].default_value=.35
    return s
def img(path,data=False):
    i=bpy.data.images.load(path,check_existing=True)
    if data: i.colorspace_settings.name='Non-Color'
    return i
def material(m,tex):
    kind=m.name.split('.')[0].split('_')[-1]; n=m.node_tree if m.use_nodes else None
    m.use_nodes=True; t=m.node_tree; t.nodes.clear()
    out=t.nodes.new('ShaderNodeOutputMaterial'); b=t.nodes.new('ShaderNodeBsdfPrincipled'); t.links.new(b.outputs[0],out.inputs[0])
    f=lambda k:(glob.glob(tex+'/*'+kind+'_'+k+'.tga') or [None])[0]
    if not f('color'): return
    c=t.nodes.new('ShaderNodeTexImage'); c.image=img(f('color')); t.links.new(c.outputs[0],b.inputs['Base Color'])
    if kind=='opacity': t.links.new(c.outputs[1],b.inputs['Alpha']); b.inputs['Roughness'].default_value=.6; b.inputs['Specular IOR Level'].default_value=.25
    else:
        b.inputs['Roughness'].default_value=.55
        if f('normal'):
            i=t.nodes.new('ShaderNodeTexImage'); i.image=img(f('normal'),True); q=t.nodes.new('ShaderNodeNormalMap'); q.inputs[0].default_value=.8
            t.links.new(i.outputs[0],q.inputs[1]); t.links.new(q.outputs[0],b.inputs['Normal'])
        if kind=='head':
            b.inputs['Subsurface Weight'].default_value=.18; b.inputs['Subsurface Radius'].default_value=(.012,.005,.003); b.inputs['Subsurface Scale'].default_value=1; b.inputs['Roughness'].default_value=.48
def person(name):
    base=glob.glob('Assets/Avatars/*/'+name)[0]; before=set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=base+'/Export/'+name+'.fbx'); new=[o for o in bpy.data.objects if o not in before]
    arm=[o for o in new if o.type=='ARMATURE'][0]; mesh=[o for o in new if o.type=='MESH'][0]
    for m in mesh.data.materials: material(m,base+'/Textures')
    for p in mesh.data.polygons: p.use_smooth=True
    s=mesh.modifiers.new('sub','SUBSURF'); s.levels=1; s.render_levels=1
    return arm,mesh
def walk(arm,name):
    before=set(bpy.data.actions); objs=set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=glob.glob('Assets/Animations/**/'+name+'.max.fbx',recursive=True)[0])
    act=max([a for a in bpy.data.actions if a not in before and a.name.startswith('Bip01') and 'Foot' not in a.name],key=lambda a:a.frame_range[1])
    for o in [o for o in bpy.data.objects if o not in objs]: bpy.data.objects.remove(o)
    arm.animation_data_create(); arm.animation_data.action=act
    if len(act.slots): arm.animation_data.action_slot=act.slots[0]
    return act
def light(loc,to,size,power,color=(1,1,1)):
    d=bpy.data.lights.new('l','AREA'); d.size=size; d.energy=power; d.color=color; o=bpy.data.objects.new('l',d); o.location=loc
    o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o)
def studio():
    light((-1.6,-3.2,3),(0,0,1.1),1.3,190,(1,.96,.9)); light((2.2,-2.6,1.8),(0,0,1.1),2,34,(1,.93,.97))
    light((1.7,2.2,2.8),(0,0,1.2),.9,120,(1,.88,.95)); light((-1.8,2,2.6),(0,0,1.2),.9,90,(.9,.94,1))
def camera(center,height,w,h,dist=6):
    d=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',d); bpy.context.scene.collection.objects.link(o); s=bpy.context.scene; s.camera=o
    o.location=(center[0],center[1]-dist,center[2]); o.rotation_euler=(math.pi/2,0,0); d.sensor_fit='VERTICAL'; d.sensor_height=24; d.lens=24*dist/height
    s.render.resolution_x=w; s.render.resolution_y=h; return o
