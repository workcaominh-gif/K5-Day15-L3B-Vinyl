import pandas as pd, json, sys, os
os.chdir(sys.argv[1])
e=pd.read_csv('events.csv',low_memory=False)
op=e[e.type=='lecture_opened']; op=op[op.lesson_id.notna()]; op['day']=op.lesson_id.str.extract(r'day(\d+)')
print(op.groupby('day').hv.nunique().to_dict())
f=e[e.type=='video_segments_flushed']; j=f.data.apply(json.loads); h=j.apply(lambda x:x.get('hidden_count',0)>0); print('flush',len(f),'hidden',h.sum(), 'users', f.hv.nunique(), f[h.values].hv.nunique())
