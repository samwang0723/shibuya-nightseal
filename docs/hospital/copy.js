import {languages,language} from '../locale.js?v=32'
import {tr as common} from '../ueno/copy.js?v=32'
const text={
 chapter:['第六章','第六章','第六章','Chapter 6'],
 hospital:['東京綜合病院','东京综合医院','東京総合病院','Tokyo General Hospital'],
 enter:['接聽來電','接听来电','電話に出る','Answer the call'],
 replay:['重玩第六章','重玩第六章','第六章をもう一度','Replay chapter 6'],
 oda:['小田','小田','小田','Oda'],
 caller:['院方來電','院方来电','病院からの電話','Hospital · Incoming call'],
 civilian:['市民','市民','市民','Survivor'],
 stairs:['逃生梯','逃生梯','非常階段','Fire stairs'],
 lab:['中央研究室','中央研究室','中央研究室','Central lab'],
 king:['殭屍王','僵尸王','屍王','Undead King'],
 diamond:['金剛掌','金刚掌','金剛掌','Diamond Palm'],
 interrupt:['快施法，打斷攻擊！','快施法，打断攻击！','術で攻撃を止めろ！','Cast now to interrupt!'],
 struck:['受到攻擊','受到攻击','攻撃を受けた','Hit by the king'],
 fail:['黑印蔓延','黑印蔓延','黒い痣が広がった','The mark spreads'],
 tryAgain:['從本區重試','从本区重试','この区間をやり直す','Retry encounter'],
 resistant:['黑印擋下了攻擊，改用','黑印挡下了攻击，改用','黒い痣に阻まれた。使う術は','The mark resisted. Use '],
 multiply:['選出正確的乘積','选出正确的乘积','正しい答えは？','Choose the product'],
 missed:['再想一想','再想一想','もう一度','Try again'],
 timeout:['時間到了','时间到了','時間切れ','Time’s up'],
 finish:['第六章　完','第六章　完','第六章　完','Chapter 6 complete'],
 peace:['雨，終於停了。','雨，终于停了。','ようやく、雨がやんだ。','At last, the rain stopped.'],
 help:['選擇術式，點答案或按 1 至 4。小田會在樓梯支援三次。對付殭屍王，先用言靈補國字，再用金剛掌選注音，重複三輪。','选择术式，点答案或按 1 至 4。小田在楼梯支援三次。对付僵尸王，先用言灵补汉字，再用金刚掌选注音，重复三轮。','術を選び、答えをタップするか 1～4 を押す。階段では小田が三回援護。屍王には言霊で漢字を補い、金剛掌で注音を選ぶ。三回繰り返そう。','Pick a spell, then tap an answer or press 1–4. Oda covers three encounters on the stairs. Defeat the king with three pairs of Kotodama (characters) and Diamond Palm (Zhuyin).']
}
export const tr=k=>text[k]?.[languages.indexOf(language)]??common(k)
