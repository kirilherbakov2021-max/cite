"""Looping turbulence, RGB and alpha encoded in VP9."""
import subprocess, numpy as np
from scipy.ndimage import map_coordinates
W,H=448,252
y,x=np.mgrid[0:H,0:W]/H
rng=np.random.default_rng(993)
fields=[rng.normal(size=(24,24)) for i in range(6)]
enc=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s',f'{W}x{H}','-r','16','-i','-','-pix_fmt','yuva420p','-c:v','libvpx-vp9','-threads','2','-cpu-used','5','-b:v','0','-crf','38','-auto-alt-ref','0','../assets/3d/mist.webm'],stdin=subprocess.PIPE)
frame=np.full((H,W,4),[206,164,188,0],dtype=np.uint8)
for a in np.linspace(0,np.pi*2,128,endpoint=False):
    xx=x+.12*np.sin(y*7+a)+.16*np.cos(a)
    yy=y+.09*np.cos(x*6+a)+.13*np.sin(a)
    density=np.zeros_like(x)
    for i,field in enumerate(fields):
        freq=2**i
        density+=map_coordinates(field,[(yy+.12*density)*freq+5,(xx+.05*density)*freq+5],mode='grid-wrap',order=1)/freq**.8
    frame[:,:,3]=np.clip((1.45-abs(density-.45))*98,0,180)*np.sin(y*np.pi)**2
    enc.stdin.write(frame.tobytes())
enc.stdin.close()
assert enc.wait()==0
