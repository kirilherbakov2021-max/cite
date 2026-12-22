"""From repo root: blender -b -t 2 -P studio/models.py"""
import bpy as b, os, random, math
from math import sin,cos,pi
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
random.seed(993)
out=os.path.abspath('studio/raw')
os.makedirs(out,exist_ok=True)
def material(name,color,metal=0,rough=.45,glow=0):
    m=b.data.materials.new(name)
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    if glow:
        p.inputs['Emission Color'].default_value=(*color,1)
        p.inputs['Emission Strength'].default_value=glow
    return m
bone=material('Porcelain',(.83,.79,.71),.26,.29)
ink=material('Obsidian',(.013,.009,.018),.55,.29)
red=material('Vermilion',(.76,.008,.021),.28,.32,.28)
fire=material('Core',(1,.008,.032),0,.3,3)
silver=material('Steel',(.51,.52,.62),.65,.23)
gold=material('Brass',(.88,.41,.13),.55)
def shape(points,faces,m):
    geo=b.data.meshes.new(m.name)
    geo.from_pydata(points,[],faces)
    geo.update()
    obj=b.data.objects.new(m.name,geo)
    b.context.collection.objects.link(obj)
    obj.data.materials.append(m)
def polygon(points,m,depth=.055):
    n=len(points)
    shape(points+[(x,y+depth,z) for x,y,z in points],[list(range(n)),list(reversed(range(n,n*2)))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],m)
def box(x,y,z,w,d,h,m):
    polygon([(x+i*w/2,y-d/2,z+j*h/2) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],m,d)
def horn(path,m,sides=8):
    verts=[];faces=[]
    for i,(x,y,z,r) in enumerate(path):
        direction=Vector(path[min(i+1,len(path)-1)][:3])-Vector(path[max(0,i-1)][:3])
        u=direction.cross(Vector((0,1,0))).normalized()
        v=u.cross(direction).normalized()
        for k in range(sides):
            a=2*pi*k/sides
            verts.append(Vector((x,y,z))+r*(cos(a)*u+sin(a)*v))
            if i:
                j=i*sides+k;l=i*sides+(k+1)%sides
                faces.append((j,l,l-sides,j-sides))
    shape(verts,faces,m)
def save(name):
    b.ops.object.select_all(action='SELECT')
    b.context.view_layer.objects.active=b.context.selected_objects[0]
    b.ops.object.join()
    b.ops.object.mode_set(mode='EDIT')
    b.ops.mesh.select_all(action='SELECT')
    b.ops.mesh.normals_make_consistent(inside=False)
    b.ops.mesh.quads_convert_to_tris()
    b.ops.object.mode_set(mode='OBJECT')
    print(name,len(b.context.object.data.polygons),'triangles')
    b.ops.export_scene.gltf(filepath=out+'/'+name+'.glb',export_format='GLB',export_animations=False,export_cameras=False)
    b.ops.object.delete()
# Faceted ceremonial fox visor. Front faces -Y, local Z up.
for s in [-1,1]:
    def panel(coords,mat,depth=.065):
        polygon([(s*x,y,z) for x,y,z in coords],mat,depth)
    def decal(coords,y,mat):
        panel([(x,y+.52*x,z) for x,z in coords],mat,.014)
    panel([(0,-.55,.96),(.66,-.24,.79),(1,-.02,.35),(.91,-.08,-.32),(.46,-.34,-.88),(0,-.55,-1.18)],bone,.29)
    panel([(.36,-.13,.58),(1.2,.12,1.58),(.96,.04,.22)],bone,.21)
    panel([(.59,-.106,.56),(1.13,.052,1.39),(.92,-.01,.36)],ink)
    panel([(.72,-.12,.54),(1.09,.013,1.19),(.91,-.04,.46)],red)
    horn([(s*.86,.13,.31,.16),(s*1.21,.06,.6,.095),(s*1.52,.11,1.02,.005)],ink)
    horn([(s*.82,.06,.14,.08),(s*1.2,.12,.33,.06),(s*1.55,.13,.62,.002)],red)
    decal([(0,.96),(.53,.83),(.2,.52),(.09,.24),(0,.14)],-.601,bone)
    decal([(0,.88),(.16,.66),(0,.32)],-.625,red)
    decal([(.11,.12),(.75,.35),(.99,.48),(.82,-.03),(.4,-.23),(.22,-.15)],-.615,ink)
    decal([(.22,.024),(.78,.22),(.64,.02),(.36,-.09)],-.646,fire)
    decal([(.47,.17),(.51,-.08),(.44,.03)],-.663,ink)
    decal([(.26,-.28),(.86,-.11),(.34,-.49)],-.625,red)
    decal([(.42,-.49),(.79,-.29),(.34,-.68)],-.621,ink)
    decal([(.3,.27),(.84,.72),(.61,.39)],-.63,red)
    panel([(0,-.63,.18),(.33,-.46,-.52),(0,-.95,-.66)],bone)
    panel([(0,-.95,-.66),(.33,-.46,-.52),(.37,-.43,-.83),(0,-.65,-1.13)],bone)
    panel([(0,-.98,-.6),(.2,-.77,-.63),(0,-.91,-.8)],ink)
    panel([(0,-.91,-.85),(.36,-.48,-.77),(0,-.84,-.94)],ink)
    for i in range(3):
        x=s*(.87+.09*i)
        horn([(x,.14,-.27,.022),(x,.14,-.57-i*.11,.018)],gold)
        horn([(x,.14,-.57-i*.11,.026),(x,.14,-.67-i*.11,.061),(x,.14,-1.03-i*.11,.001)],red)
    # Layered temple locks. The vertex shader bends the free ends.
    for j in range(7):
        a=j/6
        horn([(s*.78,.18,.52-a*.42,.098),
              (s*(1.09+.18*a),.22,.21-a*.44,.145),
              (s*(1.48-.24*a),.27,-.02-a*.76,.097),
              (s*(1.73-.32*a),.19,.13-a*1.35,.004)], [silver,ink,bone,ink,silver,red,ink][j],5)
save('hero-character')
if os.getenv('MASK_ONLY'):quit()
# Fantasy desert arena. Two open plazas centered on X -1.42 and +1.42.
stone=[material('Stone'+str(i),c) for i,c in enumerate([(.24,.17,.15),(.39,.28,.22),(.57,.4,.27),(.23,.22,.27)])]
box(0,0,-.14,5.6,3.55,.24,ink)
box(0,0,-.028,5.45,3.4,.05,stone[0])
for i,row in enumerate(['33403034303','31002000132','00000300000','20003000002','00020002000','30100300103','33303030333']):
    for j,ch in enumerate(row):
        if ch=='0':continue
        x=(j-5)*.49;y=(i-3)*.466;h=int(ch)*.13
        box(x,y,h/2,.47,.45,h,random.choice(stone))
        box(x,y,h,.49,.47,.038,stone[2])
        if ch=='3':
            box(x,y,h+.044,.41,.39,.042,stone[0])
            for k in range(3):box(x-.15+.15*k,y-.23,h*.55,.062,.015,.1,ink)
for side in [-1,1]:
    x=side*1.42
    box(x,0,.01,1.03,.86,.025,stone[1])
    for y in [-.41,.41]:box(x,y,.032,1,.028,.02,gold)
    for i in range(4):box(side*(.23+i*.11),-.68,i*.03,.115,.38,.07,stone[2])
save('mirage-relief')
# Heart cut as concentric gemstone facets.
ruby=material('Ruby',(.88,.016,.105),.38,.22,.2)
rose=material('Rose',(1,.095,.26),.28,.24,.14)
for side in [-1,1]:
    last=[]
    for r,d in [(1,0),(.86,.29),(.51,.49),(.001,.58)]:
        loop=[]
        for i in range(24):
            a=2*pi*i/24
            loop.append((r*sin(a)**3,side*d,r*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)+2)/16))
        if last:
            for i in range(24):shape([last[i-1],last[i],loop[i],loop[i-1]],[(0,1,2,3)],random.choice([ruby,ruby,rose,red]))
        last=loop
save('heart')
# Original display blade, red inlay and dark wrapped grip.
polygon([(-.45,-.04,.19),(1.82,-.04,.19),(1.24,-.04,-.13),(-.45,-.04,-.13)],silver,.08)
for side in [-1,1]:
    polygon([(-.44,side*.055,.13),(1.56,side*.055,.13),(1.03,side*.055,-.035),(-.44,side*.055,-.035)],ink,.012)
    box(.32,side*.075,.08,1.24,.015,.027,fire)
box(-.49,0,0,.12,.24,.65,gold)
for i in range(10):box(-.62-i*.116,0,0,.102,.21,.26,red if i in (0,8) else ink)
box(-1.78,0,0,.14,.27,.32,silver)
save('knife-ak')
