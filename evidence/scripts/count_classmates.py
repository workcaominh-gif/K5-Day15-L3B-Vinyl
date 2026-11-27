import pandas as pd, json, sys, os
os.chdir(sys.argv[1])
e=pd.read_csv('events.csv',low_memory=False); m=e[e.type=='agent_message_shown'].copy()
m['ag']=m.data.apply(lambda x: json.loads(x).get('agent_id'))
c=m[m.ag!='teaching_assistant']; p=c.groupby('hv').size()
print('classmate shown',len(c),'learners',c.hv.nunique(),'median',p.median(),'p90',p.quantile(.9))
ch=pd.read_csv('chat.csv'); r=ch[ch.channel=='video_discussion_reply']; print('replies by agent', r.agent_id.value_counts().to_dict())
