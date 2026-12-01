# Addresses + websites. Sources: Inspire FM app mosque data (mosques.js), Luton Council school finder,
# Charity Commission, Ofsted/GIAS, Ofcom, NGS "things to do" listings, NGS help directory.
import json,re
I={}
def add(slug,address=None,postcode=None,web=None,**kw):
    d={k:v for k,v in dict(address=address,postcode=postcode,website=web,**kw).items() if v}
    I[slug]=d
# mosques from the app
s=open('/home/claude/site/mosques.js').read()
ms=json.loads(re.search(r'IFM_MOSQUES=(\[.*?\]);',s).group(1))
links=json.loads(re.search(r'IFM_MOSQUE_LINKS = (\{.*?\});',s).group(1))
for m in ms:
    slug='bury-park-jami-masjid' if m['id']=='bury-park-jamia' else m['id']
    l=links.get(m['id'],{})
    add(slug,m['a'].rsplit(',',1)[0]+', Luton',m['pc'],l.get('web'),phone=l.get('tel'),lat=m['ll'][0],lng=m['ll'][1],jummah=', '.join(m['j']),source='Inspire FM app')
# schools & colleges
for slug,a,pc,w in [
 ('icknield','Riddy Lane, Luton','LU3 2AH','https://www.icknield.beds.sch.uk'),
 ('cardinal-newman','Warden Hill Road, Luton','LU2 7AE','https://www.cardinalnewmanschool.net'),
 ('chalk-hills','Leagrave High Street, Luton','LU4 0NE','https://www.thechalkhillsacademy.co.uk'),
 ('challney-boys','Stoneygate Road, Luton','LU4 9TJ','http://www.challneyboys.co.uk'),
 ('challney-girls','Addington Way, Luton','LU4 9FJ','https://www.challneygirls.luton.sch.uk'),
 ('chantry','Tomlinson Avenue, Luton','LU4 0QP','https://www.chantryprimaryacademy.com'),
 ('dallow','Dallow Road, Luton','LU1 1LZ','https://www.dallowprimary.net'),
 ('denbigh','Alexandra Avenue, Luton','LU3 1HE','https://www.denbighhigh.co.uk'),
 ('downside','Chaul End Lane, Luton','LU4 8EZ',None),
 ('farley-junior','Northdrift Way, Luton','LU1 5JF',None),
 ('hillborough','Hillborough Road, Luton','LU1 5EZ',None),
 ('lea-manor','Northwell Drive, Luton','LU3 3TL',None),
 ('lealands','Sundon Park Road, Luton','LU3 3AL',None),
 ('norton-road','Norton Road, Luton','LU3 2NX',None),
 ('putteridge','Putteridge Road, Luton','LU2 8HJ',None),
 ('qes','Crawley Green Road, Luton','LU2 9AG',None),
 ('stockwood-park','Rotheram Avenue, Luton','LU1 5PP',None),
 ('stopsley',"St Thomas' Road, Luton",'LU2 7UX',None),
 ('wigmore','Twyford Drive, Luton','LU2 9TB',None),
 ('woodlands','Northwell Drive, Luton','LU3 3SP','http://www.woodlands.luton.sch.uk'),
 ('chiltern-academy','Gipsy Lane, Luton','LU1 3GF',None),
 ('luton-sixth-form','Bradgers Hill Road, Luton','LU2 7EW','https://www.lutonsfc.ac.uk'),
 ('active-support','Unit 1 Britannia Estates, Leagrave Road, Luton','LU3 1RJ','https://www.activesupporteducation.co.uk'),
 ('chiltern-learning-trust','Denbigh High School, Alexandra Avenue, Luton (registered office)','LU3 1HE','https://www.chilternlearningtrust.org'),
 ('barnfield-college','Luton','LU2 7BF',None),
 ('uni-beds','University of Bedfordshire, Luton campus','LU1 3JU',None)]:
    add(slug,a,pc,w)
# charities & community
add('raise-up','Solway Community Centre, 5 All Saints Close, Luton','LU3 1FA','https://raiseupluton.co.uk',charity='1188653')
add('courtney-foundation','145a High Street, Luton','LU4 9LE','https://thecourtneyfoundation.org',charity='1187689')
add('inspire-fm','234 Dallow Road, Luton','LU1 1TB','https://www.inspirefm.org')
add('luton-foodbank',None,None,'https://lutonfoodbank.org.uk',note='Parcels from collection points across Luton, given after assessment; no public walk-in address')
add('discover-islam','37C Upper George Street, Luton','LU1 2RD',None)
add('noah','141 Park Street, Luton (Welfare Centre)','LU1 3HG','https://noahenterprise.org')
add('hygiene-bank',None,None,'https://www.thehygienebank.com')
add('sunnah-charity',None,None,'https://sunnah.org.uk',charity='1203441')
add('tokko','7 Gordon Street, Luton','LU1 2QP','https://tokko.co.uk')
add('lets-eat-together',None,None,'https://lutonfoodbank.org.uk/letseattogether')
add('smr-digital','Luton',None,'https://smrgraphics.co.uk',email='summar@smrgraphics.co.uk',instagram='@smrdigitaluk')
add('wigmore-valley-park','Wigmore Valley Park, Wigmore, Luton','LU2 9TN',None)
# venues from the NGS listings: only keep a website when the link is the organisation's own domain
OWN={'woburn':'https://woburnsafari.co.uk','everyone-active':'https://everyoneactive.com','orbital':'https://www.orbitaltrampolinepark.co.uk','the-giggles':'https://thegiggles.co.uk','funtura':'https://funturauk.com','tenpin':'https://www.tenpin.co.uk','cineworld':'https://www.cineworld.co.uk','padel-pass':'https://padelpass.co.uk','stockwood-golf':'https://stockwoodparkgolf.co.uk','venue-360':'https://www.venue360.co.uk','woodland-trust':'https://www.woodlandtrust.org.uk','parkrun':'https://www.parkrun.org.uk','wardown-golf':'https://www.wardownadventuregolf.co.uk','stockwood':'https://www.culturetrust.com','hat-factory':'https://www.culturetrust.com','luton-libraries':'https://www.lutonlibraries.co.uk','youthscape':'https://www.youthscape.co.uk','hangout-luton':'https://hangoutluton.co.uk','teamsport':'https://www.team-sport.co.uk','snakes-ladders':'https://www.snakes-and-ladders.co.uk','woodside-farm':'https://www.woodsidefarm.co.uk','whipsnade':'https://www.whipsnadezoo.org','dunstable-downs':'https://www.nationaltrust.org.uk','houghton-hall':'https://www.houghtonhallpark.org','dunstable-tc':'https://www.dunstable.gov.uk','paintball-herts':'https://paintballhertfordshire.com','agent-brains':'https://www.agentbrains.co.uk','bennetts-splash':'https://www.dunstable.gov.uk','ltfc':'https://www.lutontown.co.uk','grove-theatre':'https://everyonetheatres.com','st-marys':'https://www.stmarysluton.org','luton-council':'https://www.luton.gov.uk','active-luton':'https://activeluton.co.uk','luton-bid':'https://place.stepforwardluton.co.uk','national-trust':'https://www.nationaltrust.org.uk'}
REN={'stockwood':'stockwood-discovery','keech':'keech-hospice-care','wigmore':'wigmore-valley-park'}
V=json.load(open('ngs-venues.json'))
for lg,recs in V.items():
    r=recs[0]; slug=REN.get(lg,lg)
    if slug in I and slug!='wigmore-valley-park': continue
    pc=r['pc'] if r['pc'] and r['pc']!='Luton' else None
    addr=r['where'] if r['where'] and not r['where'].lower().startswith(('venues','nature','luton lib')) else None
    if lg in ('keech','muslim-undertaker','skt-welfare','muslim-panto','rosebuds','uni-beds','happy-shark','rayners','luventertainment','full-house','upfront-comedy','frasers-plus','luton-hoo','luton-bid'):
        add(slug,None,None,OWN.get(lg),last_event_at=(r['where'] or '')+(' '+pc if pc else ''))
    else:
        add(slug,addr,pc,OWN.get(lg))
I['cats-protection-luton']={'postcode': '', 'website': 'https://www.cats.org.uk/luton', 'note': 'Logo from their own website, 1 Dec 2026 (low-res source; redraw as vector if needed).'}
I['chrysalis-centre']={'postcode': '', 'website': 'https://chrysaliscentre.net/', 'note': 'Logo from their own website, 1 Dec 2026 (low-res source; redraw as vector if needed).'}
I['counselling-foundation']={'postcode': 'LU1 5AT', 'website': 'https://counsellingfoundation.org/', 'note': 'Logo from their own website, 1 Dec 2026 (low-res source; redraw as vector if needed).'}
I['families-united-network']={'postcode': 'LU3 1RJ', 'website': 'https://familiesunitednetwork.org.uk', 'note': 'Logo from their own website, 1 Dec 2026 (low-res source; redraw as vector if needed).'}
I['impact-mental-health']={'postcode': 'LU6 1AA', 'website': 'https://www.impactmh.org.uk/', 'note': 'Logo from their own website, 1 Dec 2026 (low-res source; redraw as vector if needed).'}
I['luton-athletic-club']={'postcode': 'LU1 4BH', 'website': 'https://lutonac.co.uk/', 'note': 'Logo from their own website, 1 Dec 2026 (low-res source; redraw as vector if needed).'}
I['change-grow-live']={'postcode': '', 'website': 'https://www.changegrowlive.org/', 'note': 'Logo from their own website, 1 Dec 2026 (low-res source; redraw as vector if needed).'}
I['luton-roma-trust']={'postcode': 'LU1 1SA', 'website': 'https://lutonromatrust.org.uk', 'note': 'Logo from their own website, 1 Dec 2026 (low-res source; redraw as vector if needed).'}
I['luton-town-indians-cricket-club']={'postcode': 'LU2 7HA', 'website': 'https://www.lticc.net/', 'note': 'Logo from their own website, 1 Dec 2026 (low-res source; redraw as vector if needed).'}
I['music24']={'postcode': 'LU1 2EY', 'website': 'https://www.music24.org.uk', 'note': 'Logo from their own website, 1 Dec 2026 (low-res source; redraw as vector if needed).'}
I['one-stop-advice-centre']={'postcode': 'LU3 1NX', 'website': 'https://www.onestopadvicecentre.org.uk', 'note': 'Logo from their own website, 1 Dec 2026 (low-res source; redraw as vector if needed).'}
I['pepperstock-archers']={'postcode': '', 'website': 'https://www.pepperstockarchers.com/', 'note': 'Logo from their own website, 1 Dec 2026 (low-res source; redraw as vector if needed).'}
I['salto-gymnastics']={'postcode': 'LU3 3AN', 'website': 'https://www.saltogym.org/', 'note': 'Logo from their own website, 1 Dec 2026 (low-res source; redraw as vector if needed).'}
I['sense']={'postcode': '', 'website': 'https://www.sense.org.uk/', 'note': 'Logo from their own website, 1 Dec 2026 (low-res source; redraw as vector if needed).'}
I['south-beds-dyslexia-association']={'postcode': '', 'website': 'https://www.southbedsda.org.uk/', 'note': 'Logo from their own website, 1 Dec 2026 (low-res source; redraw as vector if needed).'}
I['victim-support']={'postcode': '', 'website': 'https://www.victimsupport.org.uk/', 'note': 'Logo from their own website, 1 Dec 2026 (low-res source; redraw as vector if needed).'}
I['kinship']={'postcode': '', 'website': 'https://kinship.org.uk/', 'note': 'Logo from their own website, 1 Dec 2026 (low-res source; redraw as vector if needed).'}
json.dump(I,open('info.json','w'),indent=1)
print(len(I),'with details;',sum(1 for v in I.values() if v.get('address')),'addresses;',sum(1 for v in I.values() if v.get('website')),'websites')
# NGS partner directory (websites the NGS site links to)
KEY={'chiltern':'chiltern-learning-trust','allstars':'luton-allstars','barnfield':'barnfield-college','hannah':'hannah-solicitors','bliss':'bliss-boutique','nur':'nur-collection','bhajis':'bhajis-kitchen'}
P2=json.load(open('ngs-partners.json'))
for k,v in P2.items():
    slug=KEY.get(k,k); u=v['url']
    if not u or 'google.com/maps' in u: continue
    d=I.setdefault(slug,{})
    if 'instagram.com' in u: d.setdefault('instagram',u)
    else: d.setdefault('website',u)
I.setdefault('luton-halal',{}).update(address='189 Dunstable Road, Luton')
I.setdefault('grand-royale',{}).update(postcode='LU2 0AH')
I.setdefault('ngs',{}).update(email='info@nextgenerationscheme.co.uk',phone='07594 107633',website='https://nextgenerationscheme.co.uk',note='Website taken from the email domain; no public street address listed on the NGS site')
I.setdefault('youthscape',{}).update(address='74 Bute Street, Luton',postcode='LU1 2EY')
for slug,w in {'human-appeal':'https://humanappeal.org.uk','comic-relief':'https://www.comicrelief.com','wildlife-trust':'https://www.wildlifebcn.org','groundwork':'https://www.groundwork.org.uk'}.items():
    I.setdefault(slug,{}).setdefault('website',w)
json.dump(I,open('info.json','w'),indent=1)
print(len(I),'with details;',sum(1 for v in I.values() if v.get('address') or v.get('postcode')),'with address/postcode;',sum(1 for v in I.values() if v.get('website')),'websites')
I.setdefault('national-trust',{})['website']='https://www.nationaltrust.org.uk'
I.setdefault('keech-hospice-care',{})['website']='https://www.keech.org.uk'
I.setdefault('big-iftar-luton',{}).update(address='Crescent Hall, 50 Dunstable Road, Luton',postcode='LU1 1EF',note='Hosted by Inspire FM each Ramadan')
json.dump(I,open('info.json','w'),indent=1)
I['lady-zia-wernher']={'address':'Ashcroft Road, Stopsley, Luton','postcode':'LU2 9AY'}
I['avenue-centre']={'address':'Cutenhoe Road, Luton','postcode':'LU1 3NJ'}
I['rabia']={'address':'12–16 Portland Road, Luton','postcode':'LU4 8AX','note':"Covers Rabia Girls' School, Rabia Boys' School and Madrasa Islamia Primary"}
I['ukim-luton']={'address':'126–130 Oak Road, Luton','postcode':'LU4 8AD','note':'UKIM logo is national; the lockups add the local name'}
I['al-falah']={'address':'Leagrave, Luton'}
json.dump(I,open('info.json','w'),indent=1)
I['higher-ground']={'address':'63 Inkerman Street, Luton','postcode':'LU1 1JD'}
I['diverse-fm']={'note':'Luton community radio, 102.8 FM'}
json.dump(I,open('info.json','w'),indent=1)
I['ngyt']={'address':'The Hat Factory Arts Centre, 65–67 Bute Street, Luton','postcode':'LU1 2EY'}
json.dump(I,open('info.json','w'),indent=1)
I['al-madani']={'address':'12–16 Portland Road, Luton','postcode':'LU4 8AX'}
json.dump(I,open('info.json','w'),indent=1)
I['culture-trust']={'website':'https://www.culturetrust.com'}
json.dump(I,open('info.json','w'),indent=1)
I['eechc']={'address':'Units 7-8, Meadow Lane, St Ives, Cambridgeshire','postcode':'PE27 4LG','website':'https://eastofenglandcommunityhealthandcare.nhs.uk','note':'Formed 1 April 2026 from Cambridgeshire Community Services and Norfolk Community Health and Care; runs Luton community health services'}
I['elft']={'website':'https://www.elft.nhs.uk','note':'Runs mental health services in Bedfordshire and Luton'}
I['disability-resource-centre']={'address':'The Mayfield Centre, 4 Mayfield Road, Dunstable','postcode':'LU5 4AP','website':'https://drcbeds.org.uk','phone':'01582 470900'}
I['samaritans-luton']={'address':'33 Cardiff Road, Luton','postcode':'LU1 1PP','website':'https://www.samaritans.org/branches/luton/','phone':'116 123 (free, 24/7)','note':'Charity 1170449; uses the national Samaritans logo'}
I['st-john-ambulance']={'website':'https://www.sja.org.uk'}
I['beds-fire']={'website':'https://www.bedsfire.gov.uk'}
json.dump(I,open('info.json','w'),indent=1)
I['ukcca']={'address':'3 St Mary\'s Road, Luton','postcode':'LU1 3JA','website':'https://www.carnivalarts.org.uk'}
json.dump(I,open('info.json','w'),indent=1)
I['guide-dogs']={'website':'https://www.guidedogs.org.uk'}
I['lfpgs']={'note':'Luton Friends of Parks and Green Spaces'}
json.dump(I,open('info.json','w'),indent=1)
I['goodgym']={'website':'https://www.goodgym.org/areas/luton'}
json.dump(I,open('info.json','w'),indent=1)
for k,w in {'aldi':'https://www.aldi.co.uk','lidl':'https://www.lidl.co.uk','asda':'https://www.asda.com','tesco':'https://www.tesco.com'}.items(): I[k]={'website':w}
json.dump(I,open('info.json','w'),indent=1)
I['foodcycle']={'website':'https://foodcycle.org.uk'}
json.dump(I,open('info.json','w'),indent=1)
I['mencap']={'website':'https://www.mencap.org.uk'}
json.dump(I,open('info.json','w'),indent=1)
I['lcc']={'website':'https://www.librarytheatre.net','note':'Runs Luton Library Theatre. Remade from scratch from the original hand-drawn logo.'}
I['care-homes']={'note':'General care homes logo drawn by SMR Digital (not an organisation). Used for the NGS "Visit residents at a care home" listing.'}
json.dump(I,open('info.json','w'),indent=1)
I['st-marys-youth']={'website':'https://www.stmarysluton.org'}
json.dump(I,open('info.json','w'),indent=1)

# NGS activities & sports clubs (15 Nov 2026)
I['luton-school-of-judo']={'address': 'Raynham Way Community Centre, 66 Eaton Green Road', 'postcode': 'LU2 9JE', 'website': 'https://www.lutonjudo.co.uk'}
I['luton-grappling-club']={'address': 'Stuart Place Studios, 76 Stuart Place', 'postcode': 'LU1 5DL', 'website': 'https://luton-grappling-academy.classforkids.io'}
I['ultimate-athlete']={'address': '88 to 90 Inkerman Street', 'postcode': 'LU1 1JD', 'website': 'https://cademy.io/ultimate-athlete-mma-combat-facility'}
I['legends-mma']={'website': 'https://www.legendsmma.uk'}
I['storm-gym']={'address': 'Unit 16, 141 New Bedford Road', 'postcode': 'LU3 1LF', 'website': 'https://www.stormgym.co.uk'}
I['stockwood-park-rfc']={'address': 'London Road', 'postcode': 'LU1 3RN', 'website': 'https://stockwoodparkrfc.co.uk'}
I['luton-rfc']={'address': 'Newlands Road', 'postcode': 'LU1 4BQ', 'website': 'https://lutonrfc.rfu.club'}
I['luton-town-hc']={'address': 'Challney High School for Girls, Addington Way', 'postcode': 'LU4 9FJ', 'website': 'https://www.lutontownhc.com'}
I['luton-wicketz']={'website': 'https://www.cricketeast.co.uk/page/diverse-communities/luton-wicketz/lords-taverners-wicketz-programme-14024/'}
I['sunnah-archery-club']={'address': 'Shire House Community Centre, 400b Dallow Road', 'postcode': 'LU1 1UR', 'website': 'https://sunnaharcheryclub.com'}
I['golden-arrow-archery']={'website': 'https://g-arrow.co.uk'}
I['laser-swat']={}
I['delta-force-paintball']={'address': 'Half Moon Lane, Pepperstock', 'postcode': 'LU1 4LL', 'website': 'https://www.paintballgames.co.uk/centre/north-london-paintball/'}
I['voyager-flight-sim']={'address': 'Voyager House, 142 Prospect Way', 'postcode': 'LU2 9QH'}
I['im-puzzled']={'website': 'https://www.im-puzzled.com', 'note': 'Runs the Luton Murder Mystery phone trail (starts at Luton Town Hall).'}
json.dump(I,open('info.json','w'),indent=1)
I['luton-karate-academy']={'address': 'Inspire: Luton Sports Village, Butterfield Green Road', 'postcode': 'LU2 8DD', 'website': 'https://www.lutonkarateacademy.co.uk', 'note': 'Logo remade in HD by SMR Digital from a small original.'}
I['higashi-karate-luton']={'address': 'Lealands High School Sports Hall, Sundon Park Road', 'postcode': 'LU3 3AL', 'website': 'https://luton-karate.co.uk'}
json.dump(I,open('info.json','w'),indent=1)
I['hockwell-ring-abc']={'address': 'Hockwell Ring Community Centre, Leagrave', 'postcode': 'LU4 9NG', 'website': 'https://hrabc.co.uk', 'note': 'The boxing club, not Hockwell Ring Masjid.'}
json.dump(I,open('info.json','w'),indent=1)
I['luton-gymnastics-club']={'address': '6 Concorde Street, High Town', 'postcode': 'LU1 0JD'}
I['gymfinity-kids']={'website': 'https://www.gymfinitykids.co.uk'}
json.dump(I,open('info.json','w'),indent=1)
I['luton-gymnastics-club']['note']='Logo remade in HD by SMR Digital from a small original.'
I['sunshine-riding-school']={'address': 'Warden Hill Road, next to South Beds Golf Club', 'postcode': 'LU2 7AE', 'note': 'New logo designed by SMR Digital (Nov 2026) from the old sunshine and horse concept.'}
json.dump(I,open('info.json','w'),indent=1)
I['terrence-higgins-trust']={'address':'439 Caledonian Road, London','postcode':'N7 9BG','website':'https://www.tht.org.uk/','phone':'0808 802 1221 (THT Direct, free)','note':'National HIV and sexual health charity (reg. 288527). No Luton centre (checked 1 Dec 2026); owner supplied the square logo, traced to vector'}
I['stannard-school']={'address': 'Ridgeway Avenue, Dunstable', 'postcode': 'LU5 4QL', 'phone': '01582 824742', 'website': 'https://www.stannardschool.co.uk', 'note': 'Independent special school (Polaris Children\'s Services), ages 5-18. Logo supplied by the owner 1 Dec 2026.', 'source': 'DfE GIAS URN 150413, checked 1 Dec 2026'}
I['claystone-school']={'address': 'Half Moon Lane, Pepperstock, Luton', 'postcode': 'LU1 4LL', 'phone': '01582 879092', 'website': 'https://www.claystoneschool.co.uk', 'note': 'Independent special school for autistic children aged 4-11 (Options Autism). Logo supplied by the owner 1 Dec 2026.', 'source': 'DfE GIAS URN 151218 + claystoneschool.co.uk, checked 1 Dec 2026'}
json.dump(I,open('info.json','w'),indent=1)
I['luton-islamic-community-forum']={'address': '13-17 Barley Lane, Luton', 'postcode': 'LU4 9HT', 'phone': '01582 966232', 'website': 'https://www.hockwellringmasjid.org.uk', 'note': 'Charity 1126387, runs Hockwell Ring Masjid. Logo redrawn by SMR Digital 1 Dec 2026 from the owner\'s screenshot (box removed, name reset in Carlito Bold).'}
json.dump(I,open('info.json','w'),indent=1)
I['mitalee-youth-association']={'postcode': 'LU1 3AJ', 'phone': '07903 121187', 'website': 'https://mitalee.org.uk', 'note': 'Charity 1130404; runs Diverse FM. Logo remade as vector by SMR Digital 1 Dec 2026 from a low-res copy (MA letters and figure traced, wording reset in a heavy serif).'}
json.dump(I,open('info.json','w'),indent=1)
I.setdefault('oakwood',{})['note']="FLAG (owner 1 Dec 2026): on-dark version not approved, don't use it; on dark use the normal logo on a white rectangle. Redo later."
json.dump(I,open('info.json','w'),indent=1)

add('taxwise',web='https://www.tax-wise.co.uk',source='FOBE partner list')
add('willmott-dixon',web='https://www.willmottdixon.co.uk',source='Willmott Dixon')
