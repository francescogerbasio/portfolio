import json, sqlite3, urllib.request, datetime as d, sys
DB=sys.argv[1]; API='http://localhost:4848/api/'
def call(m,p,b):
    r=urllib.request.Request(API+p,json.dumps(b).encode(),{'Content-Type':'application/json'},method=m)
    return json.load(urllib.request.urlopen(r))
T=d.date.today()
# title, company, location, level, days ago, applied days ago, text, must, nice, other
J=[
("Junior Product Designer","Pomelo Rail","Madrid",'junior',0,None,
 "Pomelo Rail makes ticketing software for regional trains. You will design the app that passengers use every day, together with one senior designer.\n\nWhat we ask for\n- You work in Figma every day\n- You have used or built a design system\n- You turn ideas into prototypes and test them with people\n- You care about accessibility\n- Fluent English\n\nNice to have\n- Basic HTML and CSS\n- User research\n\nThe team is in Madrid.",
 ["Figma","design system","prototypes","accessibility"],["HTML and CSS","User research"],[("language","Fluent English")]),
("UX/UI Designer","Lumbre Digital","Madrid, hybrid",'junior',0,None,
 "Lumbre Digital diseña productos para museos y teatros.\n\nRequisitos\n- Figma\n- Prototipado\n- Diseño de interacción\n- Usabilidad\n- Google Analytics\n\nSe valora\n- Diseño visual\n\nModelo híbrido, dos días en la oficina de Madrid.",
 ["Figma","Prototipado","Diseño de interacción","Usabilidad","Google Analytics"],["Diseño visual"],[("mode","hybrid")]),
("Localization QA Tester, Italian","Oropel Software","Remote, Spain",'junior',1,None,
 "Oropel Software tests apps in nine languages. You check Italian text on screen.\n\nYou have\n- Localization experience\n- Clear bug reports\n- Jira\n- Test cases\n- API testing\n\nWe work remote from anywhere in Spain.",
 ["Localization","bug reports","Jira","Test cases","API testing"],[],[("mode","remote")]),
("Product Designer, Design Systems","Casa Tilde","Remote, Spain",'mid',3,None,
 "Casa Tilde is a booking tool for small hotels. You look after our components.\n\nRequirements\n- Design systems\n- Figma\n- Accessibility\n- React\n- 2 years of experience\n\nRemote in Spain.",
 ["Design systems","Figma","Accessibility","React"],[],[("mode","remote")]),
("Accessibility QA Analyst","Vereda Apps","Madrid",'junior',3,None,
 "Vereda Apps checks public websites.\n\nRequirements\n- WCAG\n- Manual testing\n- Bug reports\n- Playwright\n- Cypress\n\nNice to have\n- Figma",
 ["WCAG","Manual testing","Bug reports","Playwright","Cypress"],["Figma"],[]),
("Junior UX Researcher","Nube Quince","Madrid",'junior',3,None,
 "Nube Quince studies how people pay.\n\nRequirements\n- User interviews\n- Usability testing\n- Product analytics\n- Tableau\n- SQL",
 ["User interviews","Usability testing","Product analytics","Tableau","SQL"],[],[]),
("AI Interaction Designer","Faro Tranquilo","Remote, Spain",'junior',4,None,
 "Faro Tranquilo builds writing tools.\n\nRequirements\n- Prototypes\n- Prompt engineering\n- Interaction design\n- Python\n- LangChain\n\nRemote in Spain.",
 ["Prototypes","Prompt engineering","Interaction design","Python","LangChain"],[],[("mode","remote")]),
("AI Automation Trainee","Mesa Nueve","Madrid",'junior',5,None,
 "Mesa Nueve automates restaurant orders.\n\nRequirements\n- Python\n- n8n\n- REST APIs\n- SQL\n- Prompts",
 ["Python","n8n","REST APIs","SQL","Prompts"],[],[]),
("QA Automation Engineer","Trastero Cloud","Madrid",'mid',5,None,
 "Trastero Cloud stores files.\n\nRequirements\n- Selenium\n- Java\n- Playwright\n- CI/CD\n- Bug reports\n- 3 years of experience",
 ["Selenium","Java","Playwright","CI/CD","Bug reports"],[],[]),
("Product Designer","Brújula Libre","Berlin",'mid',6,None,
 "Brújula Libre makes maps.\n\nRequirements\n- Figma\n- Prototypes\n- Fluent German",
 ["Figma","Prototypes"],[],[("language","Fluent German")]),
("Visual Designer","Tinta Media","Madrid",'junior',6,4,"Requirements\n- Figma\n- Visual design\n- Photoshop",["Figma","Visual design","Photoshop"],[],[]),
("UI Designer","Azotea Nueve","Madrid",'junior',8,8,"Requirements\n- Figma\n- Design system",["Figma","Design system"],[],[]),
("LQA Tester","Cometa Doce","Remote, Spain",'junior',9,2,"Requirements\n- LQA\n- Jira\n\nRemote in Spain.",["LQA","Jira"],[],[("mode","remote")]),
("UX Designer","Patio Lento","Madrid",'junior',6,2,"Requirements\n- Figma\n- Prototypes",["Figma","Prototypes"],[],[]),
]
role={'Visual Designer':'design','Accessibility QA Analyst':'qa','AI Interaction Designer':'ai','AI Automation Trainee':'ai','Junior UX Researcher':'design','LQA Tester':'qa','Localization QA Tester, Italian':'qa'}
ids=[]
for i,(t,c,l,lv,ago,ap,text,must,nice,other) in enumerate(J):
    r=call('POST','jobs',{'url':f'https://jobs.example/{i+1}','text':text,'title':t,'company':c,'location':l})
    ids.append(r['id'])
c=sqlite3.connect(DB)
for id,(t,_,l,lv,ago,ap,text,must,nice,other) in zip(ids,J):
    for q in must+nice+[q for k,q in other if k!='mode']: assert q.lower() in text.lower(),(t,q)
    place='spain_remote' if 'Spain' in l else 'elsewhere' if l=='Berlin' else 'madrid'
    c.execute("update jobs set text=?,level=?,place=?,added_on=?,extraction='done',language=? where id=?",(text,lv,place,str(T-d.timedelta(ago)),'conflict' if l=='Berlin' else 'ok',id))
    if t in role: c.execute("update jobs set role=? where id=?",(role[t],id))
    for k,qs in (('must',must),('nice',nice)): c.executemany("insert into requirements values(?,?,?)",[(id,k,q) for q in qs])
    c.executemany("insert into requirements values(?,?,?)",[(id,k,q) for k,q in other])
    if ap is not None:
        c.execute("update jobs set status='applied',follow_up=? where id=?",(str(T-d.timedelta(ap-7)),id))
        c.execute("insert into history values(?,'applied',?)",(id,str(T-d.timedelta(ap))))
c.commit()
A={'have':['Figma','Prototyping','Accessibility','Visual design','Localization','Jira','Bug reports','Manual or functional testing','HTML and CSS','User research'],
'gap':['Playwright','Cypress','Python','Tableau','Java','Selenium','LangChain','Interaction design','Product analytics','API testing'],'unsure':['Design systems','Test cases','React','Usability testing','n8n']}
for a,ts in A.items():
    for t in ts: call('POST','facts',{'topic':'skill:'+t,'answer':a})
call('POST','facts',{'topic':'language:English','answer':'have'})
for r_,y in(('design',2),('qa',1)): call('POST','facts',{'topic':'years:'+r_,'years':y})
for j in json.load(urllib.request.urlopen(API+'jobs')): print(j['id'],j['title'],j['compatibility'].get('score'),j['compatibility']['label'],j['reasons'][:2])
