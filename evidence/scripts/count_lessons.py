import pandas as pd, json, sys, os
os.chdir(sys.argv[1])
a=pd.read_csv('answers.csv'); e=pd.read_csv('events.csv',low_memory=False)
p=a[(a.nguon=='pre_post_post')&(a.lan_thu==1)]
g=p.groupby('lesson_id').agg(n=('id','size'),users=('hv','nunique'),correct=('was_correct',lambda s:(s.astype(str)=='True').mean()),kcs=('kc_code','nunique')).sort_values('correct')
op=e[e.type=='lecture_opened'].groupby('lesson_id').hv.nunique().rename('openers')
print(g.join(op).round(2).to_string())
k=p.groupby(['lesson_id','kc_code']).was_correct.apply(lambda s:(s.astype(str)=='True').mean()).reset_index().sort_values('was_correct').head(12); print(k.round(2).to_string())
