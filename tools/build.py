# Builds the 3D wardrobe: one doll-shaped body, every head, garment and movement, packed for the browser.
#   build.py <output folder> [test]     run from inside the Rocketbox folder
import sys,os,json,struct; from garments import *; import model
from mathutils import Matrix,Quaternion
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True)
HEADS={'imani':'Female_Party_02','mei':'Female_Adult_03','freya':'Female_Party_01','lucia':'Female_Adult_08','rowan':'Female_Adult_15','elsie':'Female_Adult_13','clara':'Female_Adult_17','priya':'Female_Adult_05','zuri':'Business_Female_01','nia':'Female_Adult_11','noor':'Female_Adult_14','sloane':'Female_Adult_04','hana':'Sports_Female_02','june':'Female_Adult_12'}
CLIPS={'self-assured':'f_walk_self-assured','cool':'f_walk_cool_01','easy':'f_walk_cool_02','glam':'f_walk_extremefemale','classic':'f_walk_neutral_01','slow':'f_walk_slow_01','stroll':'f_walk_stroll_01','bouncy':'f_walk_funny_01','brisk':'f_walk_fast_01',
 'idle':'f_idle_neutral_01','breathe':'f_idle_breathe_01','hair':'f_idle_touch_hair_01','look':'f_idle_look_around_01','wave':'f_wave_01','wave_big':'f_wave_02','cheer':'f_cheer_01','cheer_big':'f_cheer_03','clap':'f_claphands_01','dance':'f_dancing_cool','dance_soft':'f_dancing_affective','present':'f_gestic_presentation_left_01','shrug':'f_gestic_shrug_01','laugh':'f_gestic_laugh_low','think':'f_gestic_thoughtful_01'}
SKIP=('Eye','Mouth','Lip','lip','Jaw','Cheek','brow','Caninus','Masseter','Nose','Tongue')
smooth=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))

# ---- Doll proportions ----
def doll(P,arm):
    """Longer legs and neck, a smaller waist, slighter shoulders and a bigger head. P: points, arm: how much each belongs to an arm."""
    P=np.asarray(P,float); arm=np.asarray(arm,float)
    def shape(p):
        x,y,z=p[:,0],p[:,1],p[:,2]; Z=np.where(z<.95,z*1.115,.95*1.115+(z-.95)*.985); neck=smooth(1.435,1.505,z); Z=Z+.030*neck
        k=1-.13*np.exp(-((z-1.10)/.085)**2)-.045*smooth(1.20,1.36,z)*(1-smooth(1.42,1.45,z)); body=1-smooth(1.42,1.46,z); X=x*(1+(k-1)*body); Y=.03+(y-.03)*(1+(k-1)*.8*body)
        slim=1-.10*np.exp(-((z-1.475)/.03)**2); X=X*slim; Y=.055+(Y-.055)*slim if True else Y
        h=smooth(1.50,1.56,z); s=1.10; cz=1.505; X=X*(1+(s-1)*h); Y=.045+(Y-.045)*(1+(s-1)*h); Z=Z+(z-cz)*(s-1)*h; return np.stack([X,Y,Z],1)
    moved=shape(P); side=np.sign(P[:,0]); S=np.stack([side*.172,np.full(len(P),.061),np.full(len(P),1.38)],1); d=shape(S)-S
    return moved*(1-arm)[:,None]+(P+d)*arm[:,None]
ARM=('UpperArm','Forearm','Hand','Finger')
def share(o,names):
    vg={g.index:g.name for g in o.vertex_groups}; return np.array([min(1,sum(g.weight for g in v.groups if any(q in vg[g.group] for q in names))) for v in o.data.vertices])

# ---- Packing. Everything is turned to the browser's axes: x right, y up, z toward the viewer ----
blob=bytearray(); index=dict(meshes={},clips={},covers={},bones=[])
def put(a):
    while len(blob)%4: blob.append(0)
    at=len(blob); blob.extend(a.tobytes()); return at
turn=lambda P:np.stack([P[:,0],P[:,2],-P[:,1]],1)
BONES=[]
class Piece:
    """A mesh ready to pack: points and normals in the doll shape, uv, triangles, four bones each."""
    def __init__(s,P,N,UV,T,B,Wt): s.P,s.N,s.UV,s.T,s.B,s.Wt=P,N,UV,T,B,Wt
def take(o,test=None,extra=None):
    """Read a Blender mesh. test(center, material, uv) keeps a face."""
    me=o.data; W=o.matrix_world; P=np.array([W@v.co for v in me.vertices]); a=share(o,ARM); vg={g.index:g.name for g in o.vertex_groups}; idx={b:i for i,b in enumerate(BONES)}; uvl=me.uv_layers[0].data
    bw=[]
    for v in me.vertices:
        d={}
        for g in v.groups:
            n=vg[g.group]
            while n not in idx and n in PARENT: n=PARENT[n]
            if n in idx: d[idx[n]]=d.get(idx[n],0)+g.weight
        q=sorted(d.items(),key=lambda k:-k[1])[:4] or [(0,1)]; q+=[(0,0)]*(4-len(q)); bw.append(q)
    P=doll(P,a); keys={}; order=[]; tris=[]
    for p in me.polygons:
        ls=list(p.loop_indices); u=[uvl[i].uv for i in ls]
        if test and not test(sum((W@me.vertices[i].co for i in p.vertices),Vector())/len(p.vertices),me.materials[p.material_index].name if me.materials else '',sum(u,Vector((0,0)))/len(u)): continue
        r=[]
        for v,q in zip(p.vertices,u):
            k=(v,round(q.x,4),round(q.y,4))
            if k not in keys: keys[k]=len(order); order.append(k)
            r.append(keys[k])
        for i in range(1,len(r)-1): tris.append((r[0],r[i],r[i+1]))
    V=np.array([k[0] for k in order]); T=np.array(tris); Q=P[V]
    n=np.zeros_like(P); f=np.cross(Q[T[:,1]]-Q[T[:,0]],Q[T[:,2]]-Q[T[:,0]])
    for i in range(3): np.add.at(n,V[T[:,i]],f)
    n/=np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None]
    return Piece(Q,n[V],np.array([k[1:] for k in order]),T,np.array([[g[0] for g in bw[v]] for v in V]),np.array([[g[1] for g in bw[v]] for v in V],float))
LOW,SPAN=-1.2,3.6
def pack(name,p):
    n=len(p.P); assert n<65536,name; q=turn(p.P); w=p.Wt/np.maximum(p.Wt.sum(1),1e-6)[:,None]; w=np.round(w*255).astype(int); w[:,0]+=255-w.sum(1)
    index['meshes'][name]=dict(n=n,t=len(p.T),p=put(np.round((q-LOW)/SPAN*65535).clip(0,65535).astype('<u2')),m=put(np.round(turn(p.N)*127).astype('i1')),u=put(np.round((p.UV+1)/3*65535).clip(0,65535).astype('<u2')),b=put(p.B.astype('u1')),w=put(w.astype('u1')),i=put(p.T.astype('<u2')))
def cover(inner,outer,near=.05,skirt=False):
    """Which triangles of the inner piece the outer one hides."""
    tree=BVHTree.FromPolygons([Vector(v) for v in outer.P],[tuple(int(i) for i in t) for t in (outer.T[outer.solid] if hasattr(outer,'solid') else outer.T)]); out=np.zeros(len(inner.T),bool); C=inner.P[inner.T].mean(1); N=inner.N[inner.T].mean(1)
    for i,(c,n) in enumerate(zip(C,N)):
        n=Vector(n).normalized(); c=Vector(c); side=n.orthogonal().normalized(); up=n.cross(side); far=near
        if skirt and c.z<1.02 and abs(c.x)<.26: far=.45; n=Vector((n.x,n.y,0)).normalized() if abs(n.z)<.95 else n
        hit=[tree.ray_cast(c-d*.03,d,far+.03)[0] is not None for d in ((n+side*k+up*j).normalized() for k,j in ((0,0),(.5,0),(-.5,0),(0,.5),(0,-.5)))]; out[i]=hit[0] and sum(hit)>=4
    shown=np.zeros(len(inner.P),bool); shown[inner.T[~out].ravel()]=True; _,same=np.unique(np.round(inner.P,4),axis=0,return_inverse=True); same=same.ravel(); g=np.zeros(same.max()+1,bool); np.logical_or.at(g,same,shown); hide=out&~g[same][inner.T].any(1)   # keep one row of triangles under every edge
    # Then drop leftover islands: small visible patches with cloth all around them
    boss=list(range(same.max()+1))
    def top(x):
        while boss[x]!=x: boss[x]=boss[boss[x]]; x=boss[x]
        return x
    S=same[inner.T]
    for t in S[~hide]: a=top(t[0]); boss[top(t[1])]=a; boss[top(t[2])]=a
    group=np.array([top(t[0]) for t in S]); ids,n=np.unique(group[~hide],return_counts=True); small=set(ids[n<70]); touched=np.array([g_ in small for g_ in group])&~hide; bare={g_ for g_ in small if (~out[touched&(group==g_)]).mean()>.6 and n[list(ids).index(g_)]>25}
    return hide|(touched&~np.isin(group,list(bare) or [-1]))
def save_cover(a,b,mask):
    if mask.any(): index['covers'][a+'>'+b]=put(np.packbits(mask,bitorder='little'))
def gray(name,g,cloth,skin,size):
    a=np.dstack([skin,cloth,g]); cv2.imwrite(f'{OUT}/{name}.webp',cv2.resize((np.clip(a,0,1)*255).astype(np.uint8),(size,size),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,88])   # red shade, green cloth, blue skin
def pixels(i): w,h=i.size; return np.array(i.pixels[:],np.float32).reshape(h,w,4)[::-1].copy()
def color_image(o,part): return next((n.image for m in o.data.materials if part in m.name for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and 'color' in n.image.name),None)

# ---- Skeleton ----
reset(); arm,base=person('Sports_Female_01'); PARENT={b.name:b.parent.name for b in arm.data.bones if b.parent}
BONES=[b.name for b in arm.data.bones if not any(k in b.name for k in SKIP)]; A=arm.matrix_world
order=[]; 
def visit(b):
    if b.name in BONES: order.append(b.name)
    for c in b.children: visit(c)
for b in arm.data.bones:
    if not b.parent: visit(b)
BONES=order; heads=np.array([A@arm.data.bones[n].head_local for n in BONES]); rest_arm=np.array([1. if any(k in n for k in ARM) else 0. for n in BONES]); joints=doll(heads,rest_arm)
AXES=Matrix(((1,0,0),(0,0,1),(0,-1,0))); fix=lambda q:(AXES@q.to_matrix()@AXES.inverted()).to_quaternion()
rest={n:(A@arm.data.bones[n].matrix_local).to_quaternion() for n in BONES}; quat=lambda q:[round(v,5) for v in (q.x,q.y,q.z,q.w)]
for i,n in enumerate(BONES):
    q=fix(rest[n]); index['bones'].append(dict(name=n.replace('Bip01 ',''),parent=BONES.index(PARENT[n]) if n in PARENT and PARENT[n] in BONES else -1,at=[round(float(v),5) for v in turn(joints[i:i+1])[0]],turn=quat(q)))

# ---- The body ----
Wb=base.matrix_world; k=Wb.to_scale().x; base.data.update(); hands=share(base,('Hand','Finger')); limbs=share(base,('Forearm','UpperArm')); legs=share(base,('Thigh','Calf'))
bikini=lambda c,m,uv:'body' in m and uv.y<.24 and .27<uv.x<.73
cups={v for p in base.data.polygons if bikini(None,base.data.materials[p.material_index].name,base.data.uv_layers[0].data[p.loop_indices[0]].uv) for v in p.vertices}
for i,v in enumerate(base.data.vertices): v.co-=v.normal*(.007/k if i in cups else 0); v.co-=v.normal*((limbs[i]*.0065+(1-min(1,limbs[i]+hands[i]))*.004)/k)
body=take(base,lambda c,m,uv:'opacity' not in m and ('head' not in m or 1.2<c.z<1.455) and not(bikini(c,m,uv) and c.z>1.335)); pack('body',body)
tree=BVHTree.FromPolygons([Vector(v) for v in body.P],[tuple(int(i) for i in t) for t in body.T])
b=color_image(base,'body'); a=pixels(b)[...,:3]; l=cv2.GaussianBlur(a@LUM,(0,0),6); h,w=l.shape; swim=((a[...,0]-a[...,1]>.25)&(a[...,2]-a[...,1]>.05)); l[cv2.dilate(swim.astype(np.uint8),np.ones((31,31)))>0]=np.median(l[l>.3]); gray('body',np.clip(.90+.55*(l-np.median(l[l>.3])),.7,1),l*0,l*0+1,512)

# ---- Heads: just the skin. Hair is made separately, so anyone can wear any style ----
def smile_(o):
    W=o.matrix_world; I=W.inverted()
    for v in o.data.vertices:
        c=W@v.co; d=math.hypot((c.z-1.546)*1.3,min(0,c.y+.03)*0); k=max(0,1-d/.028)
        if c.y<-.02 and abs(c.x)<.05 and k>0: e=abs(c.x)/.024; c.z+=.0042*k*min(1.15,e*e); c.y+=.0012*k*min(1,e); c.x*=1+.07*k; v.co=I@c
SK_LINE=[(0,.5),(.13,.5),(.2,.44),(.228,.36),(.262,.29),(.312,.285),(.325,.235),(.352,.18),(.4,.142),(.5,.125)]
def scalp(P,UV):
    """Round off whatever hair is part of the head, so every hairstyle fits everyone."""
    u=np.minimum(UV[:,0],1-UV[:,0]); v=1-UV[:,1]; edge=np.interp(u,[a for a,_ in SK_LINE],[b for _,b in SK_LINE]); on=(v<edge-.004)|(v>.62)&(UV[:,0]>.4); on&=~((UV[:,0]<.35)&(v>.6)); Q=P.copy(); C=np.array([0,.032,1.742])
    for i in np.where(on)[0]:
        d=P[i]-C; back=.098 if d[1]>0 else .092
        if d[2]>=0: k=math.sqrt((d[0]/.081)**2+(d[1]/back)**2+(d[2]/.118)**2); Q[i]=C+d/max(k,1e-6) if k>.8 or True else P[i]
        else: t_=min(1,-d[2]/.16); rx,ry=.081*(1-t_)+.052*t_,back*(1-t_)+.070*t_; k=math.hypot(d[0]/rx,d[1]/ry); Q[i,:2]=C[:2]+d[:2]/max(1,k)
    deep=(v<edge-.035)|on&(v>.62); return Q,deep
LASH={}
for who,face in HEADS.items():
    a2,o=person(face); H=o.matrix_world; split_lashes(o); reshape(o,eye=1.46,head=1.0); smile_(o); p=take(o,lambda c,m,uv:('head' in m and c.z>1.44) or 'lash' in m)
    c=np.where((p.P[:,2]<1.60)&(p.P[:,2]>0))[0]; z=p.P[:,2]
    edge=1-smooth(1.555,1.60,z)   # melt the bottom of the neck onto the shared body
    for i in np.where(edge>0)[0]:
        q,n,_,_=tree.find_nearest(Vector(p.P[i])); 
        if q is not None and (q-Vector(p.P[i])).length<.05: p.P[i]=p.P[i]*(1-edge[i])+np.array(q+n*.0006)*edge[i]; p.N[i]=p.N[i]*(1-edge[i])+np.array(n)*edge[i]
    bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); seen=set(); parts=[]   # buns and ponytails are loose parts: leave them out
    for v0 in bm.verts:
        if v0 in seen: continue
        stack=[v0]; part=[]; seen.add(v0)
        while stack:
            v1=stack.pop(); part.append(v1.index)
            for e1 in v1.link_edges:
                v2=e1.other_vert(v1)
                if v2 not in seen: seen.add(v2); stack.append(v2)
        parts.append(part)
    zc=lambda part:np.mean([(H@o.data.vertices[i].co).z for i in part]); loose={i for part in parts if len(part)<220 and zc(part)>1.5 and not all(abs((H@o.data.vertices[i].co).y+.03)<.03 and abs((H@o.data.vertices[i].co).z-1.613)<.03 for i in part) for i in part}; bm.free()
    out_v=o.vertex_groups.new(name='loose'); out_v.add(list(loose),1,'REPLACE'); co_={tuple(round(q_,4) for q_ in H@o.data.vertices[i].co) for i in loose}
    dead={p_.index for p_ in o.data.polygons if all(i in loose for i in p_.vertices)}; mids={tuple(round(q_,4) for q_ in sum((H@o.data.vertices[i].co for i in o.data.polygons[j].vertices),Vector())/len(o.data.polygons[j].vertices)) for j in dead}
    skin_=lambda c,m,uv:'head' in m and c.z>1.44 and tuple(round(q_,4) for q_ in c) not in mids
    H_=take(o,skin_)
    H_.P=np.array([p.P[np.argmin(((p.P-x)**2).sum(1))] if e<1.62 else x for x,e in zip(H_.P,H_.P[:,2])]); H_.P,deep=scalp(H_.P,H_.UV); H_.T=H_.T[~deep[H_.T].all(1)]; pack('head_'+who,H_)
    t=color_image(o,'head'); t.scale(1024,1024); c=pixels(t)[...,:3]; s=soft(c,3,9,34,6); l=s@LUM; gray('head_'+who,l,l*0,np.clip((s.max(-1)-.30)/.15,0,1)*np.clip((s[...,0]-s[...,2])*6,0,1),512)
    for x in (a2,o): bpy.data.objects.remove(x)

# ---- Garments cut from the library ----
CUPS=(lambda uv:(uv[:,1]<.24)&(uv[:,0]>.27)&(uv[:,0]<.73))(body.UV[body.T].mean(1))&(body.P[body.T].mean(1)[:,2]<1.40)
def fit(o,kind):
    if kind=='shoes': return
    W=o.matrix_world; I=W.inverted(); k=W.to_scale().x; o.data.update(); trunk=share(o,('Spine','Pelvis','Clavicle')); limb=share(o,('Arm','Forearm','Thigh','Calf')); T,L=dict(jacket=(.001,.001),top=(.009,.006),dress=(.006,.006),bottom=(.008,.004),belt=(.002,0))[kind]
    for v in o.data.vertices:
        c=W@v.co; low=1-step(1.33,1.40,c.z); c-=Vector((c.x,c.y-.045,0)).normalized()*(T*trunk[v.index]*low); v.co=I@c; v.co-=v.normal*(limb[v.index]*L*low/k)
wear={}
for face,list_ in GARMENTS.items():
    if len(sys.argv)>2 and face not in ('Female_Adult_17','Female_Adult_04'): continue
    a2,o=person(face); img0=color_image(o,'body'); img0.scale(2048,2048); src=pixels(img0)[...,:3]; h,w=src.shape[:2]; coords0=[v.co.copy() for v in o.data.vertices]
    for G in list_:
        kind=G.get('kind','jacket' if G.get('layer') else 'top'); c=src.copy(); zone=cut(c,G['rule']); zone=cv2.morphologyEx(cv2.morphologyEx(zone.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)),cv2.MORPH_OPEN,np.ones((5,5),np.uint8))>0
        skin=zone&cut(c,'skin') if G.get('fade') else np.zeros_like(zone); plain=(zone&cut(c,G['plain']))|skin if 'plain' in G else skin; cloth=zone&~plain; s=soft(c,2,9,34,9); l=c@LUM; m=(cloth&(c.max(-1)>.03)).astype(np.float32)
        q=cv2.GaussianBlur(l*m,(0,0),G['flat'])/np.maximum(cv2.GaussianBlur(m,(0,0),G['flat']),.02) if G.get('flat') else cv2.bilateralFilter(l,7,.08,3); ref=np.median(l[m>0]); v=np.clip(.80*np.clip((q+.03)/(ref+.03),.55,1.5)**.45,0,1); v[plain]=(s@LUM)[plain]; edge_=cv2.dilate(zone.astype(np.uint8),np.ones((3,3),np.uint8))>0; v[~zone]=.8
        v[~edge_]=0; gray(kind+'_'+G['name'],v,np.where(zone,cloth,edge_),skin.astype(float),1024 if kind in('top','jacket','dress','bottom') else 512)
        for vv,co in zip(o.data.vertices,coords0): vv.co=co
        fit(o,kind); solid=cv2.dilate(zone.astype(np.uint8),np.ones((3,3),np.uint8))>0; near_=cv2.dilate(zone.astype(np.uint8),np.ones((61,61),np.uint8))>0; at=lambda uv:near_[min(h-1,int((1-uv.y%1)*h)),min(w-1,int(uv.x%1*w))]
        # The last test drops the scarf she wears under the long cardigan
        p=take(o,lambda c_,m_,uv:'body' in m_ and at(uv) and c_.z<1.52 and not(kind=='shoes' and c_.z>.6) and not(G['name']=='long' and abs(c_.x)<.085 and c_.y<.02 and .13<abs(uv.x%1-.5)<.18)); p.solid=np.array([solid[min(h-1,int((1-uv_[1]%1)*h)),min(w-1,int(uv_[0]%1*w))] for uv_ in p.UV[p.T].mean(1)]); wear[kind+'_'+G['name']]=p; pack(kind+'_'+G['name'],p); print('garment',kind,G['name'],len(p.P),flush=True)
    for x in (a2,o): bpy.data.objects.remove(x)

# ---- Dresses and skirts made here ----
model.RING=64
old_arm,old=person('Sports_Female_01'); W=old.matrix_world; keep(old,lambda c,m,uv:'opacity' not in m and ('head' not in m or 1.3<(W@c).z<1.5))
SEWN={'slip':('slip',0,0,.8),'swing':('swing',10,.045,.5),'gown':('gown',9,.05,.45)}
for name,(kind,folds,deep,follow) in SEWN.items():
    d=dress(old_arm,old,kind,cloth_material('silk',(.8,.8,.8))); me=d.data; vg={g.index:g.name for g in d.vertex_groups}
    p=take(d); u=p.UV; z=p.P[:,2]; hip=1.03; low=np.clip((hip-z)/(hip-z.min()),0,1); ang=np.arctan2(p.P[:,0],-(p.P[:,1]-.04))
    if folds: r=1+deep*np.cos(ang*folds)*low**.7*2.2; p.P[:,0]*=r; p.P[:,1]=.04+(p.P[:,1]-.04)*r
    L,R,PV=BONES.index('Bip01 L Thigh'),BONES.index('Bip01 R Thigh'),BONES.index('Bip01 Pelvis'); left=smooth(-.09,.09,p.P[:,0]); t=follow*smooth(1.03,.80,z) if False else follow*(1-smooth(.72,1.0,z))
    for i in np.where(z<hip)[0]: e=float(smooth(hip-.06,hip,z[i])); B=dict(zip(p.B[i],p.Wt[i]*e)); 
    for i in np.where(z<hip)[0]:
        e=float(smooth(hip-.05,hip,z[i])); B={}
        for bb,ww in list(zip(p.B[i],p.Wt[i]*e))+[(PV,(1-e)*(1-t[i])),(L,(1-e)*t[i]*left[i]),(R,(1-e)*t[i]*(1-left[i]))]: B[bb]=B.get(bb,0)+ww
        q=sorted(B.items(),key=lambda k_:-k_[1])[:4]; q+=[(0,0)]*(4-len(q)); p.B[i]=[g[0] for g in q]; p.Wt[i]=[g[1] for g in q]
    T=p.T; f=np.cross(p.P[T[:,1]]-p.P[T[:,0]],p.P[T[:,2]]-p.P[T[:,0]]); n=np.zeros_like(p.P); key=np.round(p.P,5); _,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel(); acc=np.zeros((inv.max()+1,3))
    for i in range(3): np.add.at(acc,inv[T[:,i]],f)
    n=acc[inv]; n/=np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None]
    if (n*np.stack([p.P[:,0],p.P[:,1]-.04,0*z],1)).sum()<0: n=-n; p.T=p.T[:,::-1]
    p.N=n
    if kind!='slip':   # the same cloth from the waist down is a skirt
        c=p.P[p.T].mean(1)[:,2]<1.16; used=np.unique(p.T[c]); m=np.full(len(p.P),-1); m[used]=np.arange(len(used)); s=Piece(p.P[used].copy(),p.N[used],p.UV[used],m[p.T[c]],p.B[used],p.Wt[used]); s.P-=s.N*.002; nm='bottom_'+{'swing':'flared','gown':'maxi'}[name]; wear[nm]=s; pack(nm,s)
    if name=='slip': halter(old,cloth_material('strap',(.8,.8,.8)))
    st=take(old,lambda c,m,uv:m.startswith('strap') and c.z>1.27); off=len(p.P); p=Piece(np.vstack([p.P,st.P]),np.vstack([p.N,st.N]),np.vstack([p.UV,st.UV*[.8,.8]]),np.vstack([p.T,st.T+off]),np.vstack([p.B,st.B]),np.vstack([p.Wt,st.Wt])); wear['dress_'+name]=p; pack('dress_'+name,p); print('sewn',name,len(p.P),flush=True); bpy.data.objects.remove(d)

# ---- What hides what ----
for n,p in wear.items(): save_cover('body',n,(CUPS if n.startswith(('top','dress')) else 0*CUPS>0)|cover(body,p,skirt=n.startswith(('dress','bottom')) and not any(q in n for q in('jeans','cargo','joggers','leggings','trousers','skinny','shorts','bermudas'))))
TOPS={}
for n,p in wear.items():
    if n.startswith('shoes'): C=body.P[body.T].mean(1); index['covers']['body>'+n]=put(np.packbits((C[:,2]<p.P[:,2].max()-.012)&(np.abs(C[:,0])<.3),bitorder='little'))
for n,p in wear.items():
    for m,q in wear.items():
        if n.startswith('top') and m in('bottom_flared','bottom_maxi'): C=p.P[p.T].mean(1); save_cover(n,m,cover(p,q,.12)|(C[:,2]<1.06)&(np.abs(C[:,0])<.22))
        if n.startswith(('top','dress')) and m.startswith('jacket') or n.startswith('bottom') and m.startswith(('top','shoes_tall')) and not(m.startswith('top') and n in('bottom_flared','bottom_maxi')): save_cover(n,m,cover(p,q,.06))

# ---- Movement ----
def clip(name,file):
    objs=set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=sorted(glob.glob('Assets/Animations/*_*/'+file+'.max.fbx'))[0]); new=[o for o in bpy.data.objects if o not in objs]
    src=max([o for o in new if o.type=='ARMATURE'],key=lambda o:len(o.data.bones)); N=int(src.animation_data.action.frame_range[1]); walkish='walk' in file; step_=2; N=min(N,300); frames=range(1,N+(-1 if walkish else 1),step_); Q=[]; P=[]; sc=bpy.context.scene
    have=[n for n in BONES if n in src.pose.bones]
    for f in frames:
        sc.frame_set(f); M=src.matrix_world; world={n:(M@src.pose.bones[n].matrix).to_quaternion() for n in have}; row=[]
        for n in BONES:
            par=PARENT.get(n); 
            while par and par not in BONES: par=PARENT.get(par)
            if n not in world: world[n]=(world[par]@(rest[par].inverted()@rest[n])) if par else rest[n]
            q=fix(world[n]); 
            if par: q=fix(world[par]).inverted()@q
            row.append([q.x,q.y,q.z,q.w])
        Q.append(row); p=M@src.pose.bones['Bip01 Pelvis'].head; P.append([p.x,p.z*1.115,-p.y])
    P=np.array(P); go=0
    if walkish:   # walk on the spot, and remember how far one loop travels
        sc.frame_set(1); a_=(src.matrix_world@src.pose.bones['Bip01 Pelvis'].head).copy(); sc.frame_set(N); b_=src.matrix_world@src.pose.bones['Bip01 Pelvis'].head; go=-(b_-a_).y; P[:,2]-=np.arange(len(P))*step_/max(1,N-1)*go; P[:,2]-=P[:,2].mean(); P[:,0]-=P[:,0].mean()
    index['clips'][name]=dict(go=round(go*1.115,4),n=len(Q),fps=30/step_,q=put(np.round(np.array(Q)*32767).astype('<i2')),p=put(np.array(P,'<f4')),loop=walkish or 'idle' in file); print('clip',name,len(Q),flush=True)
    for o in new: bpy.data.objects.remove(o)
for n,f in CLIPS.items(): clip(n,f)
import base64; open(OUT+'/doll.txt','w').write(base64.b64encode(blob).decode()); json.dump(index,open(OUT+'/doll.json','w'),separators=(',',':')); print('NOTE packed',len(blob)//1024,'KB',flush=True)
