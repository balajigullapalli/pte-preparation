// Language resources used by the scoring heuristics and the trainers.

export const MISSPELLINGS = {
  recieve:'receive', occured:'occurred', definately:'definitely', seperate:'separate', enviroment:'environment',
  goverment:'government', beleive:'believe', untill:'until', wich:'which', becuase:'because', alot:'a lot',
  accomodation:'accommodation', arguement:'argument', begining:'beginning', comittee:'committee', concious:'conscious',
  existance:'existence', foriegn:'foreign', independant:'independent', millenium:'millennium', neccessary:'necessary',
  necesary:'necessary', noticable:'noticeable', occassion:'occasion', persue:'pursue', publically:'publicly',
  reccomend:'recommend', recomend:'recommend', refered:'referred', sucessful:'successful', succesful:'successful',
  tommorow:'tomorrow', truely:'truly', wierd:'weird', adress:'address', calender:'calendar', completly:'completely',
  embarass:'embarrass', finaly:'finally', freind:'friend', grammer:'grammar', harrass:'harass', immediatly:'immediately',
  knowlege:'knowledge', libary:'library', lenght:'length', oppurtunity:'opportunity', oportunity:'opportunity',
  posession:'possession', prefered:'preferred', realy:'really', religous:'religious', similiar:'similar',
  strenght:'strength', suprise:'surprise', tecnology:'technology', technolgy:'technology', thier:'their', togather:'together',
  usualy:'usually', writting:'writing', acheive:'achieve', achive:'achieve', bussiness:'business', buisness:'business',
  carreer:'career', critisism:'criticism', developement:'development', dissapoint:'disappoint', usefull:'useful',
  sucess:'success', benifit:'benefit', benificial:'beneficial', enviromental:'environmental', resourses:'resources',
  advantagous:'advantageous', disadvatage:'disadvantage', econimic:'economic', economical:'economic (if you mean the economy)',
  responsability:'responsibility', comunity:'community', commitee:'committee', diffrent:'different', diffrence:'difference',
  intrest:'interest', interupt:'interrupt', proffesional:'professional', profesional:'professional', reasearch:'research',
  universty:'university', studing:'studying', socity:'society', pollusion:'pollution', populaton:'population',
  increse:'increase', decrese:'decrease', signficant:'significant', significent:'significant', consequense:'consequence',
  developped:'developed', fullfill:'fulfil', occurence:'occurrence', percieve:'perceive', priviledge:'privilege',
  wether:'whether', whereever:'wherever', arguably:'arguably', govermental:'governmental', infomation:'information',
  envolve:'involve', enviornment:'environment', aswell:'as well', infact:'in fact', eventhough:'even though',
};

// Uncountable nouns frequently pluralised by mistake.
export const UNCOUNTABLE = ['informations','advices','researches','knowledges','evidences','equipments','furnitures','homeworks','feedbacks','softwares','staffs','luggages','progresses'];

export const DISCOURSE = ['firstly','secondly','furthermore','moreover','in addition','additionally','however','nevertheless','on the other hand',
  'in contrast','consequently','therefore','as a result','for example','for instance','such as','in conclusion','to conclude','to sum up',
  'overall','similarly','likewise','whereas','although','while','thus','hence','in particular','notably','admittedly','undoubtedly','ultimately'];

export const COMPLEX = ['which','who','whom','whose','although','though','whereas','whether','because','since','unless','despite','in spite of',
  'not only','provided that','so that','in order to','which means','while','even if','given that','owing to'];

// Subset of the Academic Word List + high-value PTE vocabulary.
export const ACADEMIC = ['analyse','analyze','approach','assess','assume','authority','available','benefit','concept','consist','constitute',
  'context','contract','create','data','define','derive','distribute','economy','environment','establish','estimate','evident','export',
  'factor','finance','formula','function','identify','income','indicate','individual','interpret','involve','issue','labour','legal',
  'legislate','major','method','occur','percent','period','policy','principle','proceed','process','require','research','respond','role',
  'section','sector','significant','similar','source','specific','structure','theory','vary','achieve','acquire','administrate','affect',
  'appropriate','aspect','assist','category','chapter','commission','community','complex','compute','conclude','conduct','consequent',
  'construct','consume','credit','culture','design','distinct','element','equate','evaluate','feature','final','focus','impact','injure',
  'institute','invest','item','journal','maintain','normal','obtain','participate','perceive','positive','potential','previous','primary',
  'purchase','range','region','regulate','relevant','reside','resource','restrict','secure','seek','select','site','strategy','survey',
  'text','tradition','transfer','alternative','circumstance','comment','compensate','component','consent','considerable','constant',
  'constrain','contribute','convene','coordinate','core','corporate','correspond','criteria','deduce','demonstrate','document','dominate',
  'emphasis','ensure','exclude','framework','fund','illustrate','immigrate','imply','initial','instance','interact','justify','layer',
  'link','locate','maximise','minor','negate','outcome','partner','philosophy','physical','proportion','publish','react','register',
  'rely','remove','scheme','sequence','shift','specify','sufficient','task','technical','technique','technology','valid','volume',
  'access','adequate','annual','apparent','approximate','attitude','attribute','civil','code','commit','communicate','concentrate',
  'confer','contrast','cycle','debate','despite','dimension','domestic','emerge','error','ethnic','goal','grant','hence','hypothesis',
  'implement','implicate','impose','integrate','internal','investigate','job','label','mechanism','obvious','occupy','option','output',
  'overall','parallel','parameter','phase','predict','principal','prior','professional','project','promote','regime','resolve','retain',
  'series','statistic','status','stress','subsequent','sum','summary','undertake','unprecedented','substantial','crucial','profound',
  'detrimental','advocate','mitigate','exacerbate','paramount','inevitable','facilitate','enhance','foster','consequently','furthermore'];

// Academic words that are often misspelt in Write From Dictation — used by the spelling trainer.
export const SPELLING_DRILL = ['accommodation','necessary','environment','government','independent','occurred','recommend','separate',
  'successful','definitely','beginning','committee','conscious','existence','foreign','millennium','noticeable','occasion','pursue',
  'publicly','referred','tomorrow','address','calendar','embarrass','grammar','harass','immediately','knowledge','library','length',
  'opportunity','possession','preferred','religious','rhythm','similar','strength','surprise','technology','their','achieve',
  'business','career','criticism','development','disappoint','phenomenon','questionnaire','hierarchy','entrepreneur','acquaintance',
  'bureaucracy','conscientious','exaggerate','guarantee','maintenance','miniature','mischievous','perseverance','privilege',
  'psychology','receipt','sufficient','threshold','vacuum','vehicle','sustainability','infrastructure','curriculum','biodiversity'];

// Common collocations for Reading & Writing Fill in the Blanks.
export const COLLOCATIONS = [
  ['play a', 'role'], ['pay', 'attention'], ['make a', 'decision'], ['conduct', 'research'], ['draw a', 'conclusion'],
  ['raise', 'awareness'], ['take into', 'account'], ['have an', 'impact on'], ['meet the', 'demand'], ['reach a', 'consensus'],
  ['pose a', 'threat'], ['bear', 'responsibility'], ['carry out', 'an experiment'], ['shed light', 'on'], ['give rise', 'to'],
  ['in terms', 'of'], ['as a', 'result of'], ['on the', 'contrary'], ['with regard', 'to'], ['be prone', 'to'],
  ['be attributed', 'to'], ['be composed', 'of'], ['be capable', 'of'], ['be consistent', 'with'], ['be derived', 'from'],
  ['comply', 'with'], ['contribute', 'to'], ['depend', 'on'], ['consist', 'of'], ['account', 'for'],
  ['a wide', 'range of'], ['a significant', 'proportion of'], ['at the', 'expense of'], ['in response', 'to'], ['at an early', 'stage'],
  ['strike a', 'balance'], ['lay the', 'foundation'], ['undergo', 'change'], ['set a', 'precedent'], ['bridge the', 'gap'],
];
