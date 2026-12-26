# Renders one model in one dress: a walk and a close-up, plus two data pictures for each.
#   _m: white where the dress is.   _p: on the dress, red/green/blue are stripes/dots/flowers; on the face, lips/eyeshadow/blush.
import sys,os; from model import *
MODELS={'mei':('Female_Adult_03','f_walk_self-assured'),'imani':('Female_Party_02','f_walk_cool_02'),'freya':('Female_Party_01','f_walk_neutral')}
LENGTH={'slip':.98,'swing':.74,'gown':1.27}; ROUGH={'slip':.42,'swing':.52,'gown':.44}
who,kind=sys.argv[1:3]; test=len(sys.argv)>3; face,w=MODELS[who]
def picture(name,a):
    h,wd=a.shape[:2]; i=bpy.data.images.new(name,wd,h,float_buffer=False); i.colorspace_settings.name='Non-Color'
    q=np.ones((h,wd,4),np.float32); q[...,:3]=a[::-1]; i.pixels[:]=q.ravel(); i.pack(); return i
def prints():
    W,H=2048,2048; y,x=np.mgrid[0:H,0:W]; L=LENGTH[kind]; round_m=1.0; out=np.zeros((H,W,3),np.float32)
    n=26; out[...,0]=((x/W*n)%1<.5)
    n=26; r=round(n*L/round_m/1.0); 
    gx=x/W*n; gy=y/H*r; gx=gx+.5*(np.floor(gy)%2); dx=(gx%1-.5); dy=(gy%1-.5)*1.0; out[...,1]=(dx*dx+dy*dy)<.30**2
    rng=np.random.default_rng(4); f=np.zeros((H,W),np.float32); cells=11; rows=max(3,round(cells*L))
    for c in range(cells):
        for q in range(rows):
            for s in range(3):
                cx=(c+[.3,.8,.15][s]+rng.uniform(-.1,.1))/cells*W; cy=(q+[.3,.62,.85][s]+rng.uniform(-.08,.08))/rows*H; R=[.23,.17,.09][s]/cells*W*rng.uniform(.85,1.15); turn=rng.uniform(0,6.28); sy=(W/round_m)/(H/L)
                bx=int(R*2.4)+2; ys=np.arange(max(0,int(cy-bx)),min(H,int(cy+bx))); xs=np.arange(int(cx-bx),int(cx+bx)); X,Y=np.meshgrid(xs-cx,(ys-cy)*sy); t=np.arctan2(Y,X)+turn; d=np.hypot(X,Y)
                petal=d<R*(.62+.38*np.abs(np.cos(t*2.5))); v=np.where(d<R*.24,.25,np.where(petal,1,0)).astype(np.float32)
                for a in (turn+.6,turn+3.4):   # two leaves
                    u=X*np.cos(a)+Y*np.sin(a)-R*1.45; k=-X*np.sin(a)+Y*np.cos(a); v=np.maximum(v,np.where((u/(R*.55))**2+(k/(R*.2))**2<1,.55,0))
                f[np.ix_(ys,xs%W)]=np.maximum(f[np.ix_(ys,xs%W)],v)
    out[...,2]=f; return picture('prints',out)
def face_layer(mesh):
    # Every face shares one layout, so lips, lids and cheeks are always in the same place on the skin picture.
    for m in mesh.data.materials:
        if 'head' not in m.name: continue
        for n in m.node_tree.nodes:
            if n.type=='TEX_IMAGE' and 'color' in n.image.name:
                i=n.image; wd,h=i.size; a=np.array(i.pixels[:]).reshape(h,wd,4); y,x=np.mgrid[0:h,0:wd]; x=x/wd; y=1-y/h
                blob=lambda cx,cy,rx,ry,p=2,s=1.25:np.clip(s-((abs((x-cx)/rx))**p+(abs((y-cy)/ry))**p),0,1)
                red=np.clip((a[...,0]-a[...,1])*9-1.5,0,1); out=np.zeros((h,wd,3),np.float32); out[...,0]=blob(.5,.407,.047,.024)*np.clip(red+.35,0,1)
                for cx,s in ((.432,-1),(.568,1)):
                    out[...,1]=np.maximum(out[...,1],blob(cx+s*.004,.260,.045,.021)); out[...,2]=np.maximum(out[...,2],blob(cx+s*.032,.335,.052,.036,2,1.0))
                    a[...,:3]*=(1-blob(cx,.279,.034,.0085)*.45)[...,None]
                i.pixels[:]=a.astype(np.float32).ravel(); i.update(); return picture('face',out[::-1])
def flat(m,kind_,pic):
    # A copy of a material that shows one plain color and keeps its see-through parts.
    c=m.copy(); t=c.node_tree; b=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED'); out=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL')
    e=t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(*kind_,1) if not isinstance(kind_,str) else (0,0,0,1); q=t.nodes.new('ShaderNodeBsdfTransparent'); x=t.nodes.new('ShaderNodeMixShader')
    if pic: i=t.nodes.new('ShaderNodeTexImage'); i.image=pic; t.links.new(i.outputs[0],e.inputs[0])
    if pic and m.name.startswith('strap'): u=t.nodes.new('ShaderNodeUVMap'); u.uv_map='print'; t.links.new(u.outputs[0],i.inputs[0])
    al=b.inputs['Alpha']
    if al.links: t.links.new(al.links[0].from_socket,x.inputs[0])
    else: x.inputs[0].default_value=al.default_value
    t.links.new(q.outputs[0],x.inputs[1]); t.links.new(e.outputs[0],x.inputs[2]); t.links.new(x.outputs[0],out.inputs[0]); return c
def strap_uv(body):
    # Continue the print onto the straps and lining, using the same wrap as the dress.
    L=body.data.uv_layers.new(name='print'); W=body.matrix_world; hem=1.315-LENGTH[kind]
    for lp in body.data.loops:
        c=W@body.data.vertices[lp.vertex_index].co; L.data[lp.index].uv=((math.atan2(c.x,.045-c.y)/(2*math.pi))%1,(c.z-hem)/LENGTH[kind])
s=reset(); arm,parts=build(face); grey=(.78,.78,.78); mat=cloth_material('silk',grey,ROUGH[kind]); strap=cloth_material('strap',grey,ROUGH[kind]); d=dress(arm,parts[0],kind,mat); halter(parts[0],strap); strap_uv(parts[0])
fl=face_layer(parts[1] if len(parts)>2 else parts[0]); pr=prints(); smile(arm); src,N=pose(arm,w); sh=simulate(arm,parts[0],d,30,1,2*N); shapes=loop(sh,N,N+1,8); studio(); print(who,kind,'frames',N,flush=True)
out=os.environ.get('RENDERS','renders')+'/%s_%s'%(who,kind); os.makedirs(out,exist_ok=True); slots=[]
for o in parts+[d]:
    for i,m in enumerate(o.data.materials):
        cloth=m in (mat,strap); slots.append((o,i,m,flat(m,(1,1,1) if cloth else (0,0,0),None),flat(m,(0,0,0),pr if cloth else fl if 'head' in m.name else None)))
def use(n):
    for q in slots: q[0].data.materials[q[1]]=q[2+n]
def shot(name,samples):
    v=s.view_settings
    for n,ext in ((0,''),(1,'_m'),(2,'_p')):
        use(n); v.view_transform='Raw' if n else 'Standard'; v.exposure=0 if n else -.5; s.cycles.samples=12 if n else samples; s.cycles.use_denoising=not n
        s.render.filepath=os.path.abspath(out+'/'+name+ext+'.png'); bpy.ops.render.render(write_still=True)
    use(0)
for i in range(1 if test else 18):
    k=i*N//18; s.frame_set(N+1+k); wear(d,shapes[k]); p=arm.matrix_world@arm.pose.bones['Bip01 Pelvis'].head; camera((0,p.y,.86),1.92,440,880); shot('w%02d'%i,18)
h=arm.matrix_world@arm.pose.bones['Bip01 Head'].head; camera((h.x,h.y,h.z-.10),.72,720,900,3); shot('close',36); print('done',flush=True)
