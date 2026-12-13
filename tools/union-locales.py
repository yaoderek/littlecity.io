import json,subprocess,sys
other=sys.argv[1]
mb=subprocess.check_output(["git","merge-base","HEAD",other]).decode().strip()
for l in ['de','es','fr','ja','ko','pt','tr','zh']:
    p=f'src/i18n/locales/{l}.json'
    ours=json.loads(subprocess.check_output(['git','show',f'HEAD:{p}']))
    theirs=json.loads(subprocess.check_output(['git','show',f'{other}:{p}']))
    base=json.loads(subprocess.check_output(['git','show',f'{mb}:{p}']))
    out=dict(ours)
    for k,v in theirs.items():
        if k not in base or base[k]!=v: out[k]=v
    for k in base:
        if k not in theirs and k in out and ours.get(k)==base[k]: del out[k]
    json.dump(out,open(p,'w'),ensure_ascii=False,indent=2); open(p,'a').write('\n')
