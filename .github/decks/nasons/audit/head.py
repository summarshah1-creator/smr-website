import json, re
B={'cart':'bd39979571bed8ae4cc2f9d49f96f971','cerr':'feb852f08813fbf3139d8749d9a46165','cpay':'7a26417e64c08e0098b71e89a196dcd6',
'coll':'8f9779582149945a1c18a68771d02598','coll2':'70aa3b3d151c5cfa5160b1abfcefa5af','contact':'5bf0b371cb53e838f530b0ac41aeeb75',
'expired':'eb094575418fd0c0b8c80534130938dc','faq':'00e894acfbe28b72693c059ec1d16b82','feat':'ae0934f646af35e2d899f7320cd04bca',
'home':'e61b330ae4cd7cfb63ffd4c5aa541832','ig':'e30067cb067021dbc4c13ec056d3e136','logo':'f7e53c9176b5947049374f5bdb5500dd',
'google':'47292891aa5b09aaa23843d6629c0572','oldhome':'9b836dc05f2f7339590b6f7dae0be76a','priv':'6aa287a4201ebc4d8b67e7ee5623d857',
'mccain':'84602574de7d25a3222eb608e1f51fb1','strips':'abd72da06e8d55ee5a2383f684637089','related':'cbae7c91dc9f49ca014edee7b82cc645',
'ship':'4747a509f45fff3031dd0b6541a9287e','smrd':'024a490f9d472f62e65646a989359268','smr':'a25b0fda9d8c332854be0fc1f6f830b8',
'tiktok':'4104e48ff04abf3fb145ee5dbc6501c3','word':'184bc4f5ceb917afaedab534d826a239'}
u=lambda k:'/_blob/'+B[k]
css=open('/home/claude/deck3/project/deck.css').read().split('/*SECTIONS*/')[0]
css+='''
section.sa{background:#E4EEE1} section.sa .sbar .sn,section.sa .sbar .st{background:#1F7A3A;color:#F2EDE3}
section.sb{background:#F7E6DE} section.sb .sbar .sn,section.sb .sbar .st{background:#C2361C;color:#F2EDE3}
section.ssoc{background:#E9E1D2} section.ssoc .sbar .sn,section.ssoc .sbar .st{background:#17150F;color:#F2EDE3}
section.sd{background:#F2EDE3} section.sd .sbar .sn,section.sd .sbar .st{background:#0B3F1C;color:#F2EDE3}
.sbar{position:absolute;left:0;top:0;height:64px;display:flex;align-items:center;z-index:30;font-family:'Big Shoulders',Arial Narrow,sans-serif}
.sbar .sn{height:64px;display:flex;align-items:center;font-weight:900;font-size:32px}
.sbar .st{height:64px;display:flex;align-items:center;font-weight:900;font-size:32px;text-transform:uppercase;letter-spacing:.5px}
.sbar .spg{font-family:'DM Mono',monospace;font-size:22px;letter-spacing:.06em;opacity:.7}
.nwm{position:absolute;right:56px;top:16px;height:44px;width:auto;z-index:30}
section.pg{padding:150px 128px 112px}
.shot{background:#FBFBF8;border-radius:14px;box-shadow:0 18px 50px rgba(23,21,15,.22);overflow:hidden;border:1px solid rgba(23,21,15,.12)}
.shot img{display:block;width:100%;height:auto}
.bbar{height:30px;background:#E8E1D3;display:flex;align-items:center;gap:8px;padding-left:14px}
.bbar i{width:11px;height:11px;border-radius:50%;background:#C9BFAD;display:block}
.bbar span{font-family:'DM Mono',monospace;font-size:16px;color:#6E685C;margin-left:14px}
.pop{animation:pu .7s cubic-bezier(.2,.8,.2,1) both .15s}
@keyframes pu{from{opacity:0;transform:translateY(80px)}to{opacity:1;transform:translateY(0)}}
.iss{display:flex;gap:18px;padding:13px 0;border-bottom:2px dashed rgba(23,21,15,.2)}
.iss .n{flex:none;width:40px;height:40px;border-radius:50%;background:#C2361C;color:#F2EDE3;font-family:'Big Shoulders',sans-serif;font-weight:900;font-size:24px;display:flex;align-items:center;justify-content:center}
.iss p{font-size:25px;line-height:1.35;color:#17150F}
.iss p b{color:#C2361C}
.fix{margin-top:22px;background:#0B3F1C;color:#F2EDE3;padding:18px 24px;border-radius:10px}
.fix p{font-size:24px;line-height:1.35;color:#C9D9C4}
.fix p b{color:#F4B9A9;font-family:'DM Mono',monospace;font-weight:500;text-transform:uppercase;letter-spacing:.06em;font-size:21px;margin-right:8px}
.score{display:grid;grid-template-columns:repeat(3,1fr);gap:26px;margin-top:40px;width:1664px}
.sc{background:#FBF8F1;padding:22px 26px;border-top:8px solid #C2361C}
.sc .k{font-family:'DM Mono',monospace;font-size:21px;text-transform:uppercase;letter-spacing:.06em;color:#6E685C}
.sc h3{font-size:40px;margin:6px 0 8px}
.sc .v{font-family:'Big Shoulders',sans-serif;font-weight:900;font-size:30px;text-transform:uppercase;color:#C2361C}
.sc p{font-size:22px;line-height:1.35;color:#4A463E;margin-top:6px}
.sc.amb{border-top-color:#8A5A12} .sc.amb .v{color:#8A5A12}
table.vs{width:1664px;border-collapse:collapse;margin-top:30px}
table.vs th{font-family:'DM Mono',monospace;font-weight:500;font-size:21px;text-transform:uppercase;letter-spacing:.06em;text-align:left;padding:10px 16px;background:#17150F;color:#F2EDE3}
table.vs td{font-size:22px;line-height:1.3;padding:11px 16px;border-bottom:2px solid rgba(23,21,15,.12);vertical-align:top}
table.vs td:first-child{font-weight:700;width:300px}
table.vs td:nth-child(2){color:#8E2A15;width:620px}
table.vs td:nth-child(3){color:#0B3F1C}
#next .phase .t{font-size:30px;margin-top:10px}
#next .phase h3{font-size:52px}
'''
open('project/deck.css','w').write(css)

B.update({'aichat':'ac049d499a5ca372a87705295864a22d','maps':'61b59da31906834875c061c626530417','stories':'7b3f20e67063ea637d84863b9d21b010',
'laptop':'2d97111914b8908755bf09b5ca787a13','p_home':'965bf02c239f2ab8cdde08943148c085','p_shop':'a31559f37fc54987cd6f36571e688c1c',
'p_product':'4fc438c46b298f60c34f265f0e9d29ed','p_offers':'ca55db7098937fe521c166cc8667c6f5','p_checkout':'f2794d0de74b4ff80715940961c44951',
'p_chat':'903e5bc027762cef824cb377d186e426','landing':'8f4d4aaef82a2f44b30f3811ed0395d3','p_trade':'cf21961bc8e4d07c7508bf16a8c31757'})
