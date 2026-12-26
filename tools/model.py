# Builds a fashion model: shared body, any head, heels, and a dress simulated as cloth on a recorded walk.
from rig import *
import numpy as np, bmesh
def tone(path,box):
    i=img(path); w,h=i.size; a=np.array(i.pixels[:]).reshape(h,w,4); x0,x1,y0,y1=box   # y from the top
    return a[int(h*(1-y1)):int(h*(1-y0)),int(w*x0):int(w*x1),:3].reshape(-1,3).mean(0)
NECK=(.44,.56,.60,.66); SHIN=(.10,.24,.78,.90)
FADE={'Female_Party_02':(1.425,1.46)}
def texdir(n): return glob.glob('Assets/Avatars/*/'+n+'/Textures')[0]
def tex(n,part): return glob.glob(texdir(n)+'/*_'+part+'_color.tga')[0]
def keep(mesh,test):
    bm=bmesh.new(); bm.from_mesh(mesh.data); uv=bm.loops.layers.uv[0]
    dead=[f for f in bm.faces if not test(f.calc_center_median(),mesh.data.materials[f.material_index].name,f.loops[0][uv].uv)]
    bmesh.ops.delete(bm,geom=dead,context='FACES'); bm.to_mesh(mesh.data); bm.free()
def gain(mesh,g,fade=None):
    # Match skin color, and optionally fade out below a height so two skins blend together.
    at=mesh.data.attributes.new('rest','FLOAT_VECTOR','POINT')
    for v in mesh.data.vertices: at.data[v.index].vector=mesh.matrix_world@v.co
    for m in mesh.data.materials:
        t=m.node_tree; b=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED'); link=b.inputs['Base Color'].links
        if 'opacity' in m.name or not link: continue
        src=link[0].from_socket; x=t.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1
        x.inputs[7].default_value=(*g,1); t.links.new(src,x.inputs[6]); t.links.new(x.outputs[2],b.inputs['Base Color'])
        if fade:
            a=t.nodes.new('ShaderNodeAttribute'); a.attribute_name='rest'; s=t.nodes.new('ShaderNodeSeparateXYZ'); r=t.nodes.new('ShaderNodeMapRange')
            r.interpolation_type='SMOOTHSTEP'; r.inputs[1].default_value=fade[0]; r.inputs[2].default_value=fade[1]
            t.links.new(a.outputs['Vector'],s.inputs[0]); t.links.new(s.outputs[2],r.inputs[0]); t.links.new(r.outputs[0],b.inputs['Alpha'])
def attach(mesh,arm):
    mw=mesh.matrix_world.copy(); mesh.parent=arm; mesh.matrix_world=mw
    for m in mesh.modifiers:
        if m.type=='ARMATURE': m.object=arm
def shrink(mesh,test,amount):
    mesh.data.update(); w=mesh.matrix_world; k=w.to_scale().x
    for v in mesh.data.vertices:
        if test(w@v.co): v.co-=v.normal*(amount/k)
def build(face):
    arm,body=person('Sports_Female_01'); parts=[body]
    neck=tone(tex('Sports_Female_01','head'),NECK)
    same=face=='Sports_Female_01'
    keep(body,lambda c,m,uv:True)
    W=body.matrix_world
    # no halter strings, no bare feet, and (when casting another face) no head
    keep(body,lambda c,m,uv: (W@c).z>.17 and (same or 'head' not in m or (W@c).z<1.50 and (W@c).z>1.3))
    g=np.array([1,1,1.])
    if not same:
        a2,h=person(face); g=tone(tex(face,'head'),NECK)/neck; H=h.matrix_world
        keep(h,lambda c,m,uv:'body' not in m and not('opacity' in m and (H@c).z<1.45 and abs((H@c).x)<.05)); gain(h,(1,1,1),FADE.get(face,(1.425,1.462))); attach(h,arm); bpy.data.objects.remove(a2); parts.append(h)
        shrink(body,lambda c:c.z>1.44,.006); shrink(body,lambda c:1.40<c.z<=1.44,.003)
    gain(body,g)
    a3,s=person('Female_Party_02'); S=s.matrix_world; keep(s,lambda c,m,uv:'body' in m and (S@c).z<.27)
    skin=tone(tex('Sports_Female_01','body'),SHIN)*g/tone(tex('Female_Party_02','body'),SHIN); gain(s,skin,(.262,.20)); attach(s,arm); shrink(body,lambda c:c.z<.27,.002); bpy.data.objects.remove(a3); parts.append(s)
    return arm,parts
def pose(arm,name,lead=24,loops=3):
    # Copy the recorded pose bone by bone, easing in from the resting pose.
    objs=set(bpy.data.objects); acts=set(bpy.data.actions)
    bpy.ops.import_scene.fbx(filepath=glob.glob('Assets/Animations/**/'+name+'.max.fbx',recursive=True)[0])
    src=max([o for o in bpy.data.objects if o not in objs and o.type=='ARMATURE'],key=lambda o:len(o.data.bones)); N=int(src.animation_data.action.frame_range[1])-1
    src.hide_render=True; act=src.animation_data.action
    for f in act.layers[0].strips[0].channelbag(src.animation_data.action_slot).fcurves: m=f.modifiers.new('CYCLES'); m.mode_before='NONE'; m.mode_after='REPEAT_OFFSET' if f.data_path.endswith('location') else 'REPEAT'
    # Walk on the spot: cancel the steady forward travel, keep the sway.
    sc=bpy.context.scene; ys=[]
    for f in (1,N+1): sc.frame_set(f); ys.append((src.matrix_world@src.pose.bones['Bip01 Pelvis'].head).y)
    e=bpy.data.objects.new('treadmill',None); sc.collection.objects.link(e); src.parent=e
    for f in (0,loops*N+20): e.location.y=-(ys[1]-ys[0])/N*(f-1); e.keyframe_insert('location',index=1,frame=f)
    ac=e.animation_data.action
    for f in ac.layers[0].strips[0].channelbag(e.animation_data.action_slot).fcurves:
        for k in f.keyframe_points: k.interpolation='LINEAR'
    for b in arm.pose.bones:
        if b.name not in src.pose.bones or any(k in b.name for k in ('Eye','Mouth','Lip','lip','Jaw','Cheek','brow','Caninus','Masseter','Nose','Tongue')): continue
        c=b.constraints.new('COPY_ROTATION'); c.target=src; c.subtarget=b.name; cs=[c]
        if 'Pelvis' in b.name: c=b.constraints.new('COPY_LOCATION'); c.target=src; c.subtarget=b.name; cs.append(c)
        for c in cs:
            c.influence=0; c.keyframe_insert('influence',frame=-lead); c.influence=1; c.keyframe_insert('influence',frame=-8)
    return src,N

from mathutils.bvhtree import BVHTree
RING=112
def cloth_material(name,color,rough=.36,sheen=.08,weave=0,metal=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*color,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Sheen Roughness'].default_value=.4; b.inputs['Anisotropic'].default_value=.5 if rough<.45 else 0; m.use_backface_culling=False
    return m
def dress(arm,body,kind,mat):
    # Wrap the torso ring by ring, then let the skirt flare. x across, y front to back, z up.
    K={'slip':dict(top=1.315,hem=.34,flare=.13,power=1.3,start=.95,rows=70,mass=.22,bend=.06),'swing':dict(top=1.315,hem=.60,flare=.30,power=1.0,start=1.055,rows=62,mass=.18,bend=.12),
       'gown':dict(top=1.315,hem=.05,flare=.30,power=1.15,start=1.0,rows=84,mass=.25,bend=.1)}[kind]
    W=body.matrix_world; me=body.data; vg={g.index:g.name for g in body.vertex_groups}
    armish={v.index for v in me.vertices if sum(g.weight for g in v.groups if any(k in vg[g.group] for k in ('UpperArm','Forearm','Hand','Finger')))>.35}
    V=[W@v.co for v in me.vertices]; F=[tuple(p.vertices) for p in me.polygons if not any(i in armish for i in p.vertices)]; tree=BVHTree.FromPolygons(V,F)
    hip=K['start']; rows=K['rows']; zs=[K['top']+(K['hem']-K['top'])*i/(rows-1) for i in range(rows)]; P=[]; R_hip=None
    def ring(z):
        cy=.045; r=[]
        for a in range(RING):
            t=2*math.pi*a/RING; d=Vector((math.sin(t),-math.cos(t),0)); far=0; o=Vector((0,cy,z)); 
            for _ in range(6):
                hit=tree.ray_cast(o+d*far,d)
                if hit[0] is None: break
                far=(hit[0]-Vector((0,cy,z))).length+.001
            r.append(far)
        # Cloth stretches straight across hollows, like the space between the breasts.
        pts=[(r[a]*math.sin(2*math.pi*a/RING),-r[a]*math.cos(2*math.pi*a/RING)) for a in range(RING)]
        q=[]
        for a in range(RING):
            t=2*math.pi*a/RING; n=(math.sin(t),-math.cos(t)); best=r[a]
            for i in range(1,17):
                for j in range(1,17):
                    x1,y1=pts[(a-i)%RING]; x2,y2=pts[(a+j)%RING]; dx,dy=x2-x1,y2-y1; den=n[0]*dy-n[1]*dx
                    if abs(den)>1e-9:
                        k=(x1*dy-y1*dx)/den
                        if 0<k<.4: best=max(best,k)
            q.append(best)
        return np.array(q)
    for z in zs:
        body_r=ring(z)-.008+.0115*min(1,(K['top']-z)/.075)**.7+.005*max(0,min(1,(1.02-z)/.08)) if z>.86 else None
        if z>hip: P.append((z,body_r)); R_hip=body_r
        else:
            u=(hip-z)/(hip-K['hem']); q=R_hip+K['flare']*u**K['power']
            P.append((z,q if body_r is None else np.maximum(q,body_r)))
    verts=[]; 
    for i,(z,r) in enumerate(P):
        for a in range(RING):
            t=2*math.pi*a/RING; zz=z
            if z>1.2:   # sweetheart neckline: high over the bust, lower in the middle and at the back
                s=(z-1.2)/(K['top']-1.2); front=max(0,math.cos(t)); x=math.sin(t); dip=.035*math.exp(-(x/.16)**2)*(1 if math.cos(t)>0 else 0)+(.10*max(0,-math.cos(t))**.8); zz=z-dip*s-.028*abs(math.sin(t))**6*s
            verts.append((r[a]*math.sin(t),.045-r[a]*math.cos(t),zz))
    faces=[(i*RING+a,i*RING+(a+1)%RING,(i+1)*RING+(a+1)%RING,(i+1)*RING+a) for i in range(rows-1) for a in range(RING)]
    m=bpy.data.meshes.new(kind); m.from_pydata(verts,[],faces); uv=m.uv_layers.new(name='uv')
    for p in m.polygons:
        p.use_smooth=True; i=p.index//RING; a=p.index%RING
        for li,(x,y) in zip(p.loop_indices,((a,i),(a+1,i),(a+1,i+1),(a,i+1))): uv.data[li].uv=(x/RING,1-y/(rows-1))
    o=bpy.data.objects.new(kind,m); bpy.context.scene.collection.objects.link(o); m.materials.append(mat); m.update()
    # Follow the body's bones, copying weights from the nearest skin.
    near=BVHTree.FromPolygons(V,F); groups={}
    for v in m.vertices:
        co,n,fi,d=near.find_nearest(v.co); vi=min(F[fi],key=lambda i:(V[i]-v.co).length)
        for g in me.vertices[vi].groups:
            nm=vg[g.group]; groups.setdefault(nm,o.vertex_groups.get(nm) or o.vertex_groups.new(name=nm)).add([v.index],g.weight,'REPLACE')
    pin=o.vertex_groups.new(name='pin')
    for v in m.vertices:
        z=verts[v.index][2]; hi,lo=K['start']-.01,K['start']-.10
        pin.add([v.index],1.0 if z>hi else max(0,(z-lo)/(hi-lo))**1.5,'REPLACE')
        if z<1.0:   # the hips of the skirt hang from the pelvis, not the legs
            k=min(1,(1.0-z)/.05)
            for g in list(v.groups):
                nm=o.vertex_groups[g.group].name
                if nm!='pin': o.vertex_groups[nm].add([v.index],g.weight*(1-k),'REPLACE')
            (o.vertex_groups.get('Bip01 Pelvis') or o.vertex_groups.new(name='Bip01 Pelvis')).add([v.index],k,'ADD')
    a=o.modifiers.new('arm','ARMATURE'); a.object=arm
    c=o.modifiers.new('cloth','CLOTH'); cs=c.settings; cs.quality=12; cs.mass=K['mass']; cs.vertex_group_mass='pin'; cs.pin_stiffness=1; cs.tension_stiffness=18; cs.compression_stiffness=18; cs.shear_stiffness=8; cs.bending_stiffness=K['bend']; cs.air_damping=1.4
    cs.tension_damping=8; cs.shear_damping=8; cs.bending_damping=.8
    c.collision_settings.distance_min=.004; c.collision_settings.collision_quality=5; c.collision_settings.use_self_collision=False
    s=o.modifiers.new('sub','SUBSURF'); s.levels=0; s.render_levels=1; t=o.modifiers.new('thick','SOLIDIFY'); t.thickness=.0025; t.offset=0
    return o
def halter(body,mat):
    # The straps and lining take the dress fabric.
    strap={}; W=body.matrix_world; body.data.materials.append(mat); k=len(body.data.materials)-1; uv=body.data.uv_layers[0].data
    for p in body.data.polygons:
        q=uv[p.loop_indices[0]].uv
        if 'body' in body.data.materials[p.material_index].name and q.y<.24 and .27<q.x<.72:
            p.material_index=k
            for v in p.vertices: strap[v]=1
    k=W.to_scale().x; body.data.update()
    for v in strap:   # lift the straps clear of the skin
        c=body.data.vertices[v]; z=(W@c.co).z
        if z>1.33: c.co+=c.normal*((.0025+.0085*min(1,(z-1.33)/.12)**1.5)/k)
def simulate(arm,body,cloth,lead,first,last):
    # Collide with the torso and legs only, so hands never snag the skirt. Keep the shape of every frame we need.
    hit=body.copy(); hit.data=body.data.copy(); bpy.context.scene.collection.objects.link(hit); vg={g.index:g.name for g in hit.vertex_groups}
    armish={v.index for v in hit.data.vertices if sum(g.weight for g in v.groups if any(k in vg[g.group] for k in ('UpperArm','Forearm','Hand','Finger')))>.25}
    bm=bmesh.new(); bm.from_mesh(hit.data); W=hit.matrix_world
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if any(v.index in armish for v in f.verts) or (W@f.calc_center_median()).z>1.45],context='FACES'); bm.to_mesh(hit.data); bm.free()
    for m in list(hit.modifiers):
        if m.type=='SUBSURF': hit.modifiers.remove(m)
    hit.modifiers.new('hit','COLLISION'); hit.collision.thickness_outer=.004; hit.collision.cloth_friction=3; hit.hide_render=True
    s=bpy.context.scene; s.frame_start=-lead; s.frame_end=last; pc=cloth.modifiers['cloth'].point_cache; pc.frame_start=-lead; pc.frame_end=last
    cloth.modifiers['sub'].show_viewport=False; cloth.modifiers['thick'].show_viewport=False; shapes={}
    for f in range(-lead,last+1):
        s.frame_set(f); ev=cloth.evaluated_get(bpy.context.evaluated_depsgraph_get())
        if f>=first: c=np.empty(len(ev.data.vertices)*3); ev.data.vertices.foreach_get('co',c); shapes[f]=c
    cloth.modifiers.remove(cloth.modifiers['cloth']); cloth.modifiers.remove(cloth.modifiers['arm'])
    cloth.modifiers['sub'].show_viewport=True; cloth.modifiers['thick'].show_viewport=True
    return shapes
def wear(cloth,shape): cloth.data.vertices.foreach_set('co',shape); cloth.data.update()
def loop(shapes,N,start,blend=6):
    # Ease the last few frames into the first so the walk repeats without a jump.
    out=[]
    for i in range(N):
        c=shapes[start+i]; k=N-i
        if k<=blend and start+i-N in shapes: t=1-k/(blend+1); c=c*(1-t)+shapes[start+i-N]*t
        out.append(c)
    return out

def smile(arm,amount=1):
    for b in arm.pose.bones:
        side=1 if ' L' in b.name else -1
        up={'MouthCorner':(.004,.0045),'Cheek':(0,.002)}
        for k,(out,rise) in up.items():
            if b.name.endswith(('L'+k,'R'+k)):
                w=arm.matrix_world.to_3x3()@b.bone.matrix_local.to_3x3(); b.location=w.inverted()@(Vector((side*out,0,rise))*amount)
