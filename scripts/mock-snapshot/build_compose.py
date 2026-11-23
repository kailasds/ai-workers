"""Write src/data/mock/compose-assembly.json: what Compose assembles for each bounded context, as
on the 2026-11-22 Compose screens. Run from the repository root: python3 -I scripts/mock-snapshot/build_compose.py"""

import json
sk=json.load(open('src/data/mock/knowledge-skills.json'))['skills']
by={s['title']:s for s in sk}
order=['Java Spring Boot — Service Class Conversion','Spring Boot enterprise standards','TIBCO AE fault and transport contract','MuleSoft to Spring Boot modernization','TIBCO BusinessWorks to Spring Boot modernization','webMethods Integration Server to Spring Boot modernization','Java Spring Boot — Code Quality Checklist (Java 21+)']
extra=[s for s in sorted(sk,key=lambda s:-s['worker_count']) if s['title'] not in order and (s['category'] in ('modernisation','development','engineering') )]
titles=order+['IBM Integration Bus to Spring Boot modernization','TIBCO to Spring Boot Definition of Done','Oracle SOA Suite to Spring Boot modernization']
skills=[{'key':by[t]['name'],'title':t,'description':by[t]['description'],'workers':by[t]['worker_count']} for t in titles]
desc={'MuleSoft to Spring Boot modernization':'Use when converting MuleSoft Mule 4 applications to Spring Boot. Applies only MuleSoft-to-target component mapping, flow preservation, DataWeave translation, connector replacement, configuration translation, and Mule error-semantics preservation. General Java and Spring Boot engineering standards are supplied by separate workspace-level skills.',
 'Spring Boot enterprise standards':'Enforces comprehensive Java Spring Boot standards including architecture, security, testing, validation, observability, consistent model usage, persistence boundaries, and Lombok-based boilerplate reduction.'}
for s in skills:
    if s['title'] in desc: s['description']=desc[s['title']]
dsl=json.load(open('src/data/mock/dsl-domains.json'))['domains']
dby={d['name']:d for d in dsl}
def holds(name, core, terms):
    st=dby[name]['statistics']
    return f"{core} core rules · {terms} business terms · {st['individual_rules']} rules · {st['hybrid_rules']} combined rules · {st['process_steps']} process steps"
languages=[
 {'key':dby['Correspondent and instant payment rails']['domain_id'],'name':'Correspondent and instant payment rails','version':'1.1.0 · Global','bound':True,'holds':'14 core rules · 10 business terms · 19 rules · 4 combined rules · 10 process steps','why':'TIBCO flows likely route and settle wire or instant payment messages whose clearing-rail timing and settlement rules must survive conversion.'},
 {'key':dby['Card authorisation and acquiring']['domain_id'],'name':'Card authorisation and acquiring','version':'1.0.0 · Global','bound':True,'holds':'11 core rules · 15 business terms · 30 rules · 6 combined rules · 11 process steps','why':'Source flows may carry card authorisation/acquiring logic whose approve-decline codes must not be reinterpreted during translation.'},
 {'key':dby['Payment exception and repair']['domain_id'],'name':'Payment exception and repair','version':'1.0.0 · Global','bound':True,'holds':holds('Payment exception and repair',9,14),'why':'Payment flows that fail validation are routed to repair queues whose exception codes and retry rules must keep their meaning after conversion.'},
 {'key':dby['Merchant onboarding and risk']['domain_id'],'name':'Merchant onboarding and risk','version':'1.0.0 · Global','bound':True,'holds':holds('Merchant onboarding and risk',8,13),'why':'Integration services that onboard merchants apply risk checks whose thresholds must be carried over unchanged.'},
]
evals=[('Functional Equivalence','85%',True,2),('Specs Coverage','85%',True,2),('Golden Dataset EVALs Pass Rate','80%',True,3),('CodeBleu Score','Not set',False,2),('Business Logic Fidelity','80%',True,1),('No Invented Logic (Specification Gaps Declared)','80%',True,1),('Council consensus integrity','100%',True,1),('Coordination health','80%',True,1),('Cost & latency budget','90%',True,1),('Source Construct Mapping Accuracy','75%',False,1),('Source Traceability','70%',False,1),('Target Platform Standards Conformance','75%',False,1)]
EV=json.load(open('src/data/mock/compose-evaluations.json'))['evaluations']
evby={e['name']:e for e in EV}
evals=[{'name':n,'passes_at':p,'required':r,'version':v,'category':evby.get(n,{}).get('category'),'description':(evby.get(n,{}).get('description') or '').strip().split('\n')[0]} for n,p,r,v in evals]
mod={
 'intent':{'outcome':'Produce Spring Boot service classes that meet the selected functional equivalence, specification coverage and evaluation pass-rate thresholds.',
   'instructions':'worker-intent.md, written from the confirmed boundary','harness':'Integration Modernisation Harness','model_choices':'By task difficulty (learned)',
   'procedure':'Spec Driven Engineering · 4 stages',
   'steps':[{'title':'Analyzer','text':'Shallow and Quick analysis the source code.','kind':'Deterministic'},{'title':'Spec Generator','text':'Generates specifications from source code.','kind':'Deterministic'},{'title':'Modernizer','text':'Generate Code from the given specifications.','kind':'Deterministic'},{'title':'Validator','text':'Validates the generated code against the specifications.','kind':'Deterministic'}]},
 'skills':skills,
 'languages':languages,
 'evals':evals,
 'memory':{'rows':[['Engine version','0.60.27.0'],['Keeps','Work history · Known facts'],['Who sees it','This Worker only'],['Citations','Every recalled item cites the run it came from']],
   'groups':[
    {'title':'Recall and retention','rows':[['Reads from','This Worker only',None],['Writes to','This Worker only',None],['Retention','90 days','Declared — not applied: memory is kept until the Worker is removed.'],['Recall limit','10 results',None],['Active window','14 days','Declared — not applied: nothing moves memory between tiers.']]},
    {'title':'Skill changes','rows':[['An item','1 agreeing certified run sends it to the Sentinel',None],['A Skill','Becomes a Skill after 1 certified run in 1 context · replay at least 80%; the Sentinel approves it',None],['Decisions','Applied while the Sentinel is Active',None],['Freedom','Proposes Skill changes and new Skills',None],['Shared Skill','Never written by a Worker',None]]},
    {'title':'Memory upkeep','rows':[['Fact freshness','180 days',None],['Contradictions','Holds both and uses neither until a person settles it',None]]},
    {'title':'Sharing','rows':[['Accept shared learning','Review',None],['Shared with this customer’s Workers in its segment','Yes · once the Platform Sentinel is ratified',None],['Exported to a quarantine','No',None]]},
   ]},
 'dod':[
  {'title':'Functional Equivalence','threshold':'At least 85','required':True,'measured_by':'Model judge','available':True,'calculation':'Percentage of functions and features that maintain equivalent behaviour between source and modernized code (normalized 0-100) - LLM as Judge'},
  {'title':'SPEC Coverage','threshold':'At least 85','required':True,'measured_by':'Model judge','available':True,'calculation':'Overall coverage of source code behaviors captured in specifications (normalized 0-100) - LLM as Judge'},
  {'title':'EVALs Pass Rate','threshold':'At least 80%','required':True,'measured_by':'Model judge','available':True,'calculation':'Percentage of evaluation tests successfully passed against the golden dataset.'},
  {'title':'The generated services compile','threshold':'Must pass','required':True,'measured_by':'Skill run over the workspace','available':True,'calculation':'The Worker Runtime compiles the generated target in its own build runner. Met when the build succeeds.'},
  {'title':'Every source process maps to a generated service','threshold':'At least 100%','required':True,'measured_by':'Skill run over the workspace','available':False,'calculation':'The Worker Runtime parses the source and the generated target and counts the source processes that have a generated service, as a share of all source processes.'},
  {'title':'Held-out golden cases pass an independent judge','threshold':'At least 0.8','required':True,'measured_by':'Model judge','available':False,'calculation':'Golden cases the harness never sees are converted and scored by a judge from a different model family than the one that did the conversion. Scored from 0 to 1 as the mean over the held-out cases.'},
 ],
 'autonomy':{
  'levels':[{'level':1,'title':'Level 1 — Proposes only','text':'Proposes only; a person performs every action.'},{'level':2,'title':'Level 2 — Acts on approval','text':'Performs reversible steps; irreversible steps require approval.'},{'level':3,'title':'Level 3 — Acts within bounds','text':'Runs end to end inside its bounded context; a person approves release.'},{'level':4,'title':'Level 4 — Acts alone','text':'Runs and releases within budget and policy; a person receives the audit narrative.'}],
  'composed_level':3,'ceiling':4,'person_approves_promotion':False,
  'promotion':{'title':'Requirements for Level 4 — Acts alone','rows':[['Certified runs at previous level','100','at least 5'],['First-pass DoD met (%)','90','%'],['Run window','20 runs','at least 5'],['Distinct contexts','8','at least 2'],['No open quarantine','Yes',''],['Verifier rejection recorded','Yes · Fixed',''],['Maximum cost per successful run (USD)','Not set','optional'],['Decision authority','The Sentinel','']]},
  'release':[['Release','Person approves release'],['Where it may run','TCS Training'],['Needs a person','Promote generated code · Release outside the TCS environment']],
  'sentinel':[['Knowledge updates','Sentinel','Sentinel · Frozen'],['Learned Skills','On','On · Off'],['Fact freshness','180 days',''],['Accept shared learning','Review','Review · Never'],['Activity reports','Logs','Logs · Status']],
  'advanced':[['Configured mode','Active setting'],['Acts on','Learned knowledge, before a run is given it'],['Holds when','Fewer than 3 agreeing runs, or over 20% contradicting'],['Stops on','Prohibition breach, Change to a fixed rule, Budget spent'],['Approver','The Sentinel']],
  'policy_tabs':[['What it learns',None],['Monitor',None],['Enforce',22],['Align',3],['Control',4],['Unlearn',1]],
  'learning_rules':[['Learning flow','Sentinel promotes'],['Learns from','Run structure, Definition of Done results'],['Forms','Corrections, Procedures, Failure patterns'],['Seen in at least','3 independent contexts'],['Within','90 days'],['An item still gathering evidence expires after','30 days'],['New Skills per cycle','1'],['Where learning goes','This Worker only']],
  'governance':[{'group':'Model choices','rows':[['Maker','claude-sonnet-5','Saved'],['Checked by','gemini-2.5-pro-cto-oth','Saved'],['Model choices','Tiered','Default']]},{'group':'Learning','rows':[['Reads','Worker','Saved'],['Remembers','Episodic, Semantic','Saved'],['Retention','90 days','Saved'],['Recalled without asking','14 days','Saved'],['Agreeing runs to compound','3 runs','Saved']]},{'group':'What it learns','rows':[['Learning policy','Saved learning policy','Saved']]}],
 },
 'review':[
  {'title':'Bounded context','step':'bounded_context','rows':[['Identity','Integration modernisation']]},
  {'title':'Worker intent','step':'worker_intent','rows':[['Outcome','Produce Spring Boot service classes that meet the selected functional equivalence, specification coverage and evaluation pass-rate thresholds.'],['Harness','Integration Modernisation Harness'],['Model choices','By task difficulty (learned)']]},
  {'title':'Worker Brain','step':'skills','rows':[['Skills','10'],['Domain languages','4'],['EVALs','12'],['Memory kept','90 days'],['Becomes a lesson after','1 certified run'],['Learning flow','Sentinel promotes'],['Becomes a Skill after','1 certified run in 1 context · replay at least 80%'],['Exported to a quarantine','No'],['Shared with this customer’s Workers in its segment','Yes · once the Platform Sentinel is ratified'],['Sentinel mode','Active']]},
  {'title':'Definition of Done','step':'definition_of_done','rows':[['Criteria','6 criteria · 6 required']]},
  {'title':'Autonomy','step':'autonomy','rows':[['Level','Level 3 — Acts within bounds'],['Human approvals','Promote generated code, Release outside the TCS environment'],['Growth','Evolving up to Level 4']]},
 ],
}
out={'schema_version':'compose-assembly-v1','generated_at':'2026-11-22T07:48:00Z','contexts':{
 'tibco-bw-to-spring-boot-services':mod,'tibco-bw-to-spring-boot-services-tests':mod,'tibco-bw-to-spring-boot-services-system-tests':mod,'tibco-bw-to-spring-boot-services-tests-traceability':mod}}
json.dump(out,open('src/data/mock/compose-assembly.json','w'),indent=1,ensure_ascii=False)
print([s['title'] for s in skills])
