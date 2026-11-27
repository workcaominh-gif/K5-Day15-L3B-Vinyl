import pandas as pd, json, sys, os
os.chdir(sys.argv[1])  # thư mục data/preclass của repo đề
e=pd.read_csv('events.csv',low_memory=False); ce=pd.read_csv('class_events.csv')
d=lambda s: s.apply(lambda x: json.loads(x) if isinstance(x,str) and x.startswith('{') else {})
dd=ce[ce.type=='director_decided']; j=d(dd.data); print('director decisions',len(dd),'inserted',j.apply(lambda x:x.get('inserted')==True).sum()); print(list(j.iloc[0].keys()))
m=e[e.type=='agent_message_shown'].copy(); per=m.groupby('hv').size(); print('per learner median',per.median(),'p90',per.quantile(.9))
m['t']=pd.to_datetime(m.occurred_at,utc=True,format='mixed'); 
v=e[(e.type=='app_visibility_changed')].copy(); v['t']=pd.to_datetime(v.occurred_at,utc=True,format='mixed'); v['vis']=d(v.data).apply(lambda x:x.get('visible'))
hid=v[v.vis==False]
# share of interjections followed by learner leaving tab within 30s
import numpy as np
hid=hid.sort_values('t'); m=m.sort_values('t')
mm=pd.merge_asof(m[['hv','t']],hid[['hv','t']].rename(columns={'t':'th'}),left_on='t',right_on='th',by='hv',direction='forward',tolerance=pd.Timedelta('30s'))
print('interjections followed by tab-leave <=30s',mm.th.notna().mean().round(3))
