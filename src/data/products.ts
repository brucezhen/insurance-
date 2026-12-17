export type BenefitPoint = { year: number; guaranteed: number; total: number }
export type Plan = { id: string; label: string; age: number; premium: number; paid: number; benefits: BenefitPoint[] }

const years = [1,2,3,4,5,6,7,8,9,10,15,20]
const make = (id:string,label:string,age:number,premium:number,paid:number,guaranteed:number[],total:number[]):Plan => ({
  id,label,age,premium,paid,benefits:years.map((year,i)=>({year,guaranteed:guaranteed[i],total:total[i]}))
})

export const product = {
  id:'smart-saver-20', name:'智选储蓄保', term:20, currency:'USD', payment:'趸缴', discountRate:0.06,
  source:'用户提供的利益演示图片（仅录入已知年度）',
  plans:[
    make('A','5 万美元',35,50000,47000,[44250,47519,50911,54781,58152,59670,61205,62772,64372,66009,71537,77015],[44250,47519,50911,54781,58152,62570,65655,69022,72472,76109,98287,130015]),
    make('B','7.5 万美元',35,75000,70500,[66375,71278,76366,82172,87227,89504,91808,94157,96558,99014,107305,115523],[66375,71278,76366,82172,87227,93854,98483,103532,108708,114164,147430,195023]),
    make('C','15 万美元',38,150000,141000,[132750,142556,152732,164343,174455,179009,183615,188315,193116,198027,214610,231045],[132750,142556,152732,164343,174455,187709,196965,207065,217416,228327,294860,390045])
  ] as Plan[]
}
