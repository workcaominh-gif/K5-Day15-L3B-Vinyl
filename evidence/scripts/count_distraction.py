import pandas as pd, json, sys, os
os.chdir(sys.argv[1])
e=pd.read_csv('events.csv',low_memory=False)
f=e[e.type=='video_segments_flushed'].copy(); j=pd.json_normalize(f.data.apply(json.loads).tolist()); print(list(j.columns)[:12]); print(len(f), f.hv.nunique())
for k in ['hidden_count','pauses']:
  if k in j: print(k,'share>0',round((j[k]>0).mean(),3),'users with >0',f[(j[k]>0).values].hv.nunique())
v=e[e.type=='video_opened']; o=pd.json_normalize(v.data.apply(json.loads).tolist()); print('video opens',len(v),'users',v.hv.nunique())
end=e[e.type=='video_ended']; print('video ended',len(end))
