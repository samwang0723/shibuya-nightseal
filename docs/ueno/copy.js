import {language,languages,t} from '../locale.js?v=27'
const words={
 chapter:['第五章','第五章','第五章','Chapter 5'],
 shrine:['上野東照宮','上野东照宫','上野東照宮','Ueno Tōshō-gū'],
 enter:['降落上野','降落上野','上野に降りる','Land in Ueno'],
 finish:['第五章　完','第五章　完','第五章　完','Chapter 5 complete'],
 hero:['男主','男主','主人公','Protagonist'],
 abbot:['住持','住持','住職','Abbot'],
 oda:['小田・無線電','小田・无线电','小田・無線','Oda · Radio'],
 word:['言靈','言灵','言霊','Kotodama'],
 palm:['般若掌','般若掌','般若掌','Prajna Palm'],
 try:['再試一次','再试一次','もう一度','Try again'],
 letters:['補上缺的國字','补上缺的汉字','空欄に合う漢字は？','Choose the missing character'],
 sounds:['選出金色國字的注音','选出金色汉字的注音','金色の漢字の注音は？','Choose the gold character’s Zhuyin'],
 practice:['木人修練','木人修炼','木人稽古','Wooden dummy'],
 skip:['跳過對話','跳过对话','会話をスキップ','Skip dialogue'],
 board:['登機離開','登机离开','乗り込む','Board'],
 learned:['習得','习得','習得','Learned'],
 help:['點選答案或按 1 至 4。言靈補國字，般若掌選注音。各答對三題，完成木人修練。','点选答案或按 1 至 4。言灵补汉字，般若掌选注音。各答对三题，完成木人修炼。','答えをタップ、または 1～4 で選択。言霊は漢字、般若掌は注音をそれぞれ三問正解しよう。','Tap or press 1–4. Complete three sentences with Kotodama, then choose three Zhuyin readings with Prajna Palm.'],
 replay:['重玩第五章','重玩第五章','第五章をもう一度','Replay chapter 5']
}
export const tr=key=>words[key]?.[languages.indexOf(language)]??t(key)
