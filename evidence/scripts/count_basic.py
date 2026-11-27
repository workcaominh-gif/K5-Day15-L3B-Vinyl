import pandas as pd, json, sys, os
os.chdir(sys.argv[1])  # thư mục data/preclass của repo đề
e=pd.read_csv('events.csv'); c=pd.read_csv('chat.csv'); a=pd.read_csv('answers.csv')
print('active',e.hv.nunique())
d=lambda s: s.apply(lambda x: json.loads(x) if isinstance(x,str) and x.startswith('{') else {})
q=e[e.type=='quiz_item_dismissed']; sk=d(q.data).apply(lambda x:x.get('skipped_stop')==True)
print('quiz dismissed',len(q),'skipped',sk.sum(),'users skipping',q[sk.values].hv.nunique(),'users w quiz',q.hv.nunique())
s=e[e.type=='video_seeked']; cr=d(s.data).apply(lambda x:x.get('crossed_stop')==True); print('seeks',len(s),'crossed stop',cr.sum(),'users',s[cr.values].hv.nunique())
m=e[e.type=='agent_message_shown']; print('AI interjections shown',len(m),'learners',m.hv.nunique(),'distinct interventions',d(m.data).apply(lambda x:x.get('intervention_id')).nunique())
print(c.groupby(['channel','kind']).size().to_dict())
print('chat rows w/ intervention',c.intervention_id.notna().sum(),'learners chatted',c.hv.nunique())
ta=c[c.agent_id=='teaching_assistant']; print('TA ans len median',ta.do_dai_tra_loi.median(),'q len median',ta.do_dai_cau_hoi.median(),'n',len(ta),'askers',ta.hv.nunique(),'q<=15',round((ta.do_dai_cau_hoi<=15).mean(),3))
ch=a[a.nguon=='chat']; print(ch.trang_thai_cham.value_counts().to_dict()); g=ch[ch.trang_thai_cham=='da_cham']; print(g[['rubric_bam_bai','rubric_y_moi','rubric_dung_ngu_canh']].mean().round(2).to_dict())
for n in ['video_quiz','pre_post_post','thuc_hanh','giai_thich']:
  v=a[(a.nguon==n)&(a.lan_thu==1)]; print(n,len(v),'correct',round(v.was_correct.astype(str).eq('True').mean(),3),'users',v.hv.nunique())
lo=e[e.type=='lab_completed']; print('labs completed',len(lo),'skipped',d(lo.data).apply(lambda x:x.get('skipped')==True).sum())
