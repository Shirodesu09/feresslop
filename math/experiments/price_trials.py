"""Price sensitivity on the same generated v1 boards, no new outcome selection."""
import balance as v1


def reprice(books, original, cost):
    """Interpolate Base and Enhancer trigger rates per extra base bet.
    Regular gains 1/150 and Super gains 0.0015 per unit of extra price.
    Retain the v1 means and sticky/wipe tickets. Fill the 21% hit and RTP residuals
    through the ordinary boards. Only rounding dust moves between adjacent awards.
    """
    assert cost in (2,3,5)
    weights = original.copy()
    if cost==3:
        return weights
    pay = [b['payoutMultiplier'] for b in books]
    def ids(kind):
        return [i for i,b in enumerate(books) if b['criteria']==kind]
    def scale(indices,mass):
        prior = sum(original[i] for i in indices)
        for i in indices:
            weights[i]=max(1,(original[i]*mass+prior//2)//prior)
        weights[max(indices,key=weights.__getitem__)]+=mass-sum(weights[i] for i in indices)
    def gross(indices):
        return sum(weights[i]*pay[i] for i in indices)
    def fit(indices,mass,target):
        scale(indices,mass)
        if target:
            v1.refit(weights,pay,indices,100*cost,lambda x:1.,target-gross(indices))
        assert gross(indices)==target
    total = sum(weights)
    rates = {'regular': ((2*cost-1)*total+150)//300, 'super': ((6+15*(cost-1))*total+5000)//10000}
    for kind,mean in [('regular',9660),('super',24150)]:
        pool = ids(kind)
        upper = [i for i in pool if pay[i]>=200000]
        for i in upper:
            weights[i]=(original[i]*cost+1)//3
        fit([i for i in pool if pay[i]<200000], rates[kind]-sum(weights[i] for i in upper),
            rates[kind]*mean-gross(upper))
    plain=ids('plain')
    rest=[i for i,b in enumerate(books) if b['criteria']!='plain']
    hits=sum(weights[i] for i in rest if pay[i])
    mass=(total*21+50)//100-hits
    gross_target=((total*cost*966+50)//100)*10
    fit([i for i in plain if pay[i]],mass,gross_target-gross(rest))
    fit([i for i in plain if not pay[i]],total-sum(weights[i] for i in rest)-mass,0)
    assert sum(weights)==total and gross(range(len(books)))==gross_target
    return weights
