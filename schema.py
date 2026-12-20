"""Constrain local inference to the fields the browser uses."""
text={'type':'string'}
number={'type':'number'}
integer={'type':'integer'}
def obj(required, **optional):
    return {'type':'object','properties':{**required,**optional},'required':list(required),'additionalProperties':False}
def array(item,lo=0,hi=6):
    return {'type':'array','items':item,'minItems':lo,'maxItems':hi}
graph=obj(dict(x=text,y=text,points=array(array(number,2,2),2,60)))
def schema(d):
    task=d['task']
    if task=='Ask':return obj(dict(text=text),formula=text,equation=text,graph=graph)
    if task=='Guide':return obj(dict(text=text))
    if task=='Mark':return obj(dict(score=integer,text=text))
    count=d.get('count')
    if type(count)!=int or not 1<=count<=5:raise ValueError
    fmt=d.get('format')
    choice=task=='Learn' or fmt in ('Multiple choice','True or false','Multiple selection')
    written=not choice and fmt not in ('Mixed',None)
    fields=dict(q=text,answer=text)
    if task!='Cards':
        fields.update(options=array(text,2 if choice else 0,0 if written else 2 if fmt=='True or false' else 6),
                      correct=array(text,2 if fmt=='Multiple selection' else 1 if choice else 0,
                                    0 if written else 1 if choice and fmt!='Multiple selection' else 5),
                      why=text,hint=text,marks=integer,rubric=text,concept=text)
        if fmt=='Graph analysis':fields.update(graph=graph)
        if task=='Learn':fields.update(lesson=text,alternative=text,follow=obj(fields.copy()),summary=text,next=text)
    return obj(dict(items=array(obj(fields),count,count)))
