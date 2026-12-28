"""Ajuste aproximado de la vista 00. Se excluyen las exploradoras de la defensa del ajuste."""
import json
import numpy as np

# Coordenadas de Blender F31 en mm y centros estimados en píxeles del PNG 1170 × 1560.
# Derecha del carro primero. Los recortes no son cámaras independientes.
landmarks=[
    ('faro',-514,535,492,346,897,829,885),
    ('intermitente',-656,528,248,340,1051,838,1037),
    ('parante',376,655,911,350,634,816,618),
    ('techo exterior',887,350,1567,473,403,680,396),
    ('techo interior',887,119,1567,533,398,614,394),
    ('defensa',-731,121,422,528,978,648,972),
]
points=[]
obs=[]
labels=[]
for name,x,y,z,u,v,w,h in landmarks:
    points.extend([(x,y,z),(x,-y,z)])
    obs.extend([(u,v),(w,h)])
    labels.extend([name+' D',name+' I'])
obs=np.array(obs)

def predict(params):
    x,y,z,a,b,c,f=params
    ca,cb,cc=np.cos([a,b,c])
    sa,sb,sc=np.sin([a,b,c])
    ray=np.array([ca*cb,sa*cb,-sb])
    right=np.array([sa,-ca,0])
    down=np.cross(ray,right)
    view=(np.array(points)-[x,y,z])@np.array([cc*right+sc*down,cc*down-sc*right,ray]).T
    return [585,780]+f*view[:,:2]/view[:,2:]

def fit():
    p=np.array([-3050.,0,1210,0,.20,.02,1200])
    step=np.array([.01,.01,.01,1e-6,1e-6,1e-6,.01])
    for _ in range(30):
        pr=predict(p)
        j=np.stack([((predict(p+d)-pr)/s)[:-2].ravel() for d,s in zip(np.diag(step),step)],axis=1)
        p+=np.linalg.lstsq(j,(obs-pr)[:-2].ravel(),rcond=None)[0]
    pr=predict(p)
    error=np.linalg.norm(obs-pr,axis=1)
    return dict(image='00',size=[1170,1560],camera_mm=p[:3].round(2).tolist(),angles_rad=p[3:6].round(6).tolist(),
        focal_px=round(float(p[6]),2),fit_rms_px=round(float(np.mean(error[:-2]**2)**.5),2),
        points=[dict(name=name,fit=i<len(obs)-2,observed=obs[i].tolist(),projected=pr[i].round(1).tolist(),
                     error_px=round(float(error[i]),2)) for i,name in enumerate(labels)])
if __name__=='__main__':
    print(json.dumps(fit(),indent=2,ensure_ascii=False))
