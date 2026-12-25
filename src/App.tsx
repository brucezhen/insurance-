import { useEffect, useMemo, useRef, useState } from 'react'
import * as echarts from 'echarts'
import { ChevronDown, Expand, Settings2, X } from 'lucide-react'
import { product } from './data/products'
import { depositValue, irr, money, percent, scenarioValue } from './utils/finance'

const P={ink:'#172B3A',muted:'#737C85',gold:'#B39A65',blue:'#254762',deposit:'#92999E',line:'#E5E3DE'}
const years=[1,2,3,4,5,6,7,8,9,10,15,20]
const quick=[1,2,5,10,15,20]

function WealthChart({option,onSelect}:{option:echarts.EChartsOption,onSelect:(year:number)=>void}){
  const el=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    if(!el.current)return
    const chart=echarts.init(el.current)
    chart.setOption(option)
    chart.getZr().on('click', event=>{
      const position=[event.offsetX,event.offsetY]
      if(!chart.containPixel({gridIndex:0},position))return
      const [clickedYear]=chart.convertFromPixel({gridIndex:0},position)
      const nearestYear=years.reduce((nearest,candidate)=>
        Math.abs(candidate-clickedYear)<Math.abs(nearest-clickedYear)?candidate:nearest)
      onSelect(nearestYear)
    })
    const ro=new ResizeObserver(()=>chart.resize());ro.observe(el.current)
    return()=>{ro.disconnect();chart.dispose()}
  },[option,onSelect])
  return <div className="wealth-chart" ref={el}/>
}

export default function App(){
  const [planId,setPlanId]=useState('C')
  const [year,setYear]=useState(5)
  const [view,setView]=useState<'value'|'irr'>('value')
  const [scenario,setScenario]=useState(100)
  const [depositOn,setDepositOn]=useState(true)
  const [market,setMarket]=useState<'mainland'|'hk'>('mainland')
  const [mainlandRate,setMainlandRate]=useState(1.5)
  const [hkRate,setHkRate]=useState(3)
  const [currency,setCurrency]=useState<'usd'|'cny'>(()=>new URLSearchParams(location.search).get('currency')==='cny'?'cny':'usd')
  const [entryInput,setEntryInput]=useState('7.20')
  const validEntry=Number(entryInput)>0 && Number.isFinite(Number(entryInput))
  const entryFx=validEntry?Number(entryInput):7.2
  const [futureFx,setFutureFx]=useState(7.2)
  const [unit,setUnit]=useState<'usd'|'wan'>('usd')
  const [settings,setSettings]=useState(false)
  const [tableOpen,setTableOpen]=useState(false)

  const plan=product.plans.find(p=>p.id===planId)!
  const point=plan.benefits.find(p=>p.year===year)!
  const rate=market==='mainland'?mainlandRate:hkRate
  const total=scenarioValue(point.guaranteed,point.total,scenario/100)
  const nonGuaranteed=total-point.guaranteed
  const hasNonGuaranteed=point.total>point.guaranteed
  const custom=hasNonGuaranteed&&scenario!==100
  const cny=currency==='cny'
  const depositInCny=cny&&market==='mainland'
  const depositLabel=depositInCny?'人民币定存模拟':cny?'美元定存模拟（折算人民币）':'美元定存模拟'
  const depositBasis=depositInCny?'人民币本金复利滚存':cny?'美元本金复利滚存，期末按未来汇率折算':'美元本金复利滚存'
  const initialValue=cny?plan.paid*entryFx:plan.paid
  const guaranteedValue=cny?point.guaranteed*futureFx:point.guaranteed
  const totalValue=cny?total*futureFx:total
  const depositValueAtYear=cny&&market==='mainland'?depositValue(initialValue,rate/100,year):(cny?depositValue(plan.paid,rate/100,year)*futureFx:depositValue(plan.paid,rate/100,year))
  const currencyLabel=cny?'CNY':'USD'
  const displayMoney=(v:number)=>money(v,unit==='wan')
  const guaranteedIrr=irr(guaranteedValue,initialValue,year)
  const totalIrr=irr(totalValue,initialValue,year)
  const gain=totalValue-initialValue

  const option=useMemo<echarts.EChartsOption>(()=>{
    const principal=cny?plan.paid*entryFx:plan.paid
    const insuranceEnd=(usd:number)=>cny?usd*futureFx:usd
    const plotted=(usd:number,y:number)=>view==='irr'?irr(insuranceEnd(usd),principal,y)*100:insuranceEnd(usd)
    const guaranteed=plan.benefits.map(p=>[p.year,plotted(p.guaranteed,p.year)])
    const totals=plan.benefits.map(p=>[p.year,plotted(scenarioValue(p.guaranteed,p.total,scenario/100),p.year)])
    const band=totals.map(([year,value],index)=>[year,value-guaranteed[index][1]])
    const bank=plan.benefits.map(p=>{
      const end=cny&&market==='mainland'?depositValue(principal,rate/100,p.year):(cny?depositValue(plan.paid,rate/100,p.year)*futureFx:depositValue(plan.paid,rate/100,p.year))
      return [p.year,view==='irr'?irr(end,principal,p.year)*100:end]
    })
    const selectedG=guaranteed.find(x=>x[0]===year)!
    const selectedT=totals.find(x=>x[0]===year)!
    const line={type:'line' as const,symbol:'circle',symbolSize:5,showSymbol:false,connectNulls:false,emphasis:{focus:'series' as const}}
    const markLineData:any[]=[{xAxis:year,name:`第 ${year} 年`,label:{show:false}}]
    if(view==='value')markLineData.push({yAxis:principal,name:'投入本金',label:{show:true,formatter:'投入本金',position:'insideEndTop'}})
    const series:any[]=[
      {name:'_base',type:'line',stack:'benefit',data:guaranteed,symbol:'none',lineStyle:{opacity:0},areaStyle:{opacity:0},silent:true},
      {name:'_band',type:'line',stack:'benefit',stackStrategy:'all',data:band,symbol:'none',lineStyle:{opacity:0},areaStyle:{color:'rgba(179,154,101,.14)'},silent:true},
      {...line,name:'保证现金价值',data:guaranteed,lineStyle:{color:P.blue,width:2.2},itemStyle:{color:P.blue}},
      {...line,name:scenario!==100?`自定义情景 ${scenario}%`:'演示总现金价值',data:totals,lineStyle:{color:P.gold,width:2.3},itemStyle:{color:P.gold},markLine:{silent:true,symbol:'none',lineStyle:{color:'#B9BCBC',width:1,type:'dashed'},label:{color:P.muted,fontSize:11},data:markLineData}},
      {name:'_selectedG',type:'scatter',data:[selectedG],symbolSize:9,itemStyle:{color:P.blue,borderColor:'#fff',borderWidth:2},z:8,silent:true},
      {name:'_selectedT',type:'scatter',data:[selectedT],symbolSize:9,itemStyle:{color:P.gold,borderColor:'#fff',borderWidth:2},z:8,silent:true}
    ]
    series.push({name:'_fifth',type:'scatter',data:[guaranteed.find(([year])=>year===5)!],symbolSize:12,itemStyle:{color:P.blue,borderColor:'#fff',borderWidth:2},z:9})
    if(depositOn)series.splice(4,0,{...line,name:`${depositLabel} ${rate.toFixed(1)}%`,data:bank,lineStyle:{color:P.deposit,width:1.5,type:'dashed'},itemStyle:{color:P.deposit}})
    const axisMoney=(v:number)=>cny?`¥${v>=10000?(v/10000).toFixed(0)+'万':v}`:`$${v>=1000?(v/1000).toFixed(0)+'k':v}`
    return {
      animationDuration:420,
      grid:{left:70,right:30,top:42,bottom:42},
      legend:{show:false},
      tooltip:{trigger:'axis',confine:true,backgroundColor:'#fff',borderColor:P.line,borderWidth:1,padding:0,extraCssText:'box-shadow:none;border-radius:4px;',formatter:(items:any)=>{
        const list=(Array.isArray(items)?items:[]).filter((x:any)=>!String(x.seriesName).startsWith('_'))
        if(!list.length)return ''
        return `<div class="chart-tip"><span>第 ${list[0].value[0]} 保单年度${list[0].value[0]===1&&view==='irr'?' · 封闭期账面测算':''}</span>${list.map((x:any)=>`<div><i style="background:${x.color}"></i>${x.seriesName}<b>${view==='irr'?Number(x.value[1]).toFixed(2)+'%':currencyLabel+' '+money(Number(x.value[1]),unit==='wan')}</b></div>`).join('')}</div>`
      }},
      xAxis:{type:'value',min:1,max:20,interval:1,axisLine:{lineStyle:{color:'#CDD0D0'}},axisTick:{show:false},axisLabel:{hideOverlap:true,color:P.muted,fontSize:11,formatter:(v:number)=>quick.includes(v)?`${v}年`:''},splitLine:{show:false}},
      yAxis:{type:'value',scale:true,axisLine:{show:false},axisTick:{show:false},axisLabel:{color:P.muted,fontSize:11,formatter:(v:number)=>view==='irr'?`${v.toFixed(0)}%`:axisMoney(v)},splitLine:{lineStyle:{color:'#EBE9E5'}}},
      series
    }
  },[plan,scenario,depositOn,market,rate,view,cny,entryFx,futureFx,unit,currencyLabel,depositLabel,year])

  const caseInitial=plan.paid*entryFx
  const caseGuaranteed=point.guaranteed*futureFx
  const caseTotal=total*futureFx
  const caseDeposit=depositValue(caseInitial,mainlandRate/100,year)
  const guaranteedGap=Math.round(caseGuaranteed-caseDeposit)
  const totalGap=Math.round(caseTotal-caseDeposit)
  const formatGap=(gap:number)=>`${gap>0?'+':gap<0?'−':''}¥${money(Math.abs(gap))}`
  const comparison=[
    {label:'保单保证现金价值',value:caseGuaranteed,color:P.blue},
    {label:'保单原始演示总现金价值',value:point.total*futureFx,color:P.gold},
    {label:'人民币定存模拟',value:caseDeposit,color:P.deposit},
  ]
  const barMaximum=Math.max(...comparison.map(item=>item.value))
  const firstYearLoss=1-plan.benefits[0].guaranteed/plan.paid

  return <div className="app-shell">
    <header className="topbar">
      <div className="identity"><span>WEALTH PLANNING</span><div><h1>智选储蓄保</h1><p>20年保障期&nbsp; / &nbsp;美元保单&nbsp; / &nbsp;趸缴</p></div></div>
      <div className="top-actions">
        <button className="product-select" disabled>智选储蓄保 <ChevronDown/></button>
        <div className="plan-switch">{product.plans.map(p=><button key={p.id} className={planId===p.id?'active':''} onClick={()=>setPlanId(p.id)}>{'USD '+money(p.paid)}</button>)}</div>
        <button className="utility" onClick={()=>document.documentElement.requestFullscreen?.()}><Expand/>全屏</button>
        <button className="utility" onClick={()=>setSettings(true)}><Settings2/>高级设置</button>
      </div>
    </header>

    <main>
      <section className="insight-strip">
        <div><span>核心保证观察点</span><button onClick={()=>setYear(5)}>第5年</button></div>
        <strong>4.35%</strong>
        <p>保证年化 IRR<sup>1</sup></p>
        <small>美元口径，基于 6% 示例保费优惠。第 5 年为观察节点，保障期为 20 年。</small>
      </section>

      <p className="early-risk"><b>前期退保风险</b>　第 1 年演示现金价值较实际美元投入低约 {percent(firstYearLoss)}，第 1 年现金价值仅供封闭期演示，退保和领取条件以正式保单为准。</p>
      <section className="metric-band">
        <div><label>实际投入本金</label><strong><small>{currencyLabel}</small>{displayMoney(initialValue)}</strong><p>{cny?`按投保时汇率 ${entryFx.toFixed(2)} 换算`:`原始保费 ${money(plan.premium)} · 示例优惠 ${money(plan.premium-plan.paid)}`}</p></div>
        <div><label>{custom?'模拟现金价值':'演示总现金价值'} · 第 {year} 年</label><strong className="accent"><small>{currencyLabel}</small>{displayMoney(totalValue)}</strong><p>保证现金价值 {currencyLabel} {displayMoney(guaranteedValue)}</p></div>
        <div><label>累计盈亏</label><strong className={gain<0?'loss':''}><small>{currencyLabel}</small>{gain<0?'−':'+'}{displayMoney(Math.abs(gain))}</strong><p>现金价值减实际投入</p></div>
        <div><label>{custom?'模拟':'演示'}复利年化 IRR · {currencyLabel}</label><strong>{year===1?'封闭期':percent(totalIrr)}</strong><p>{year===1?'第 1 年现金价值仅供演示':`保证价值 IRR ${percent(guaranteedIrr)}`}</p></div>
      </section>

      <section className="workspace">
        <div className="chart-heading">
          <div><h2>现金价值进程</h2><p>第 {year} 保单年度 · 投保年龄 {plan.age} 岁 · 对应年龄 {plan.age+year} 岁</p></div>
          <div className="chart-controls">
            <div className="currency-switch"><button className={!cny?'active':''} onClick={()=>setCurrency('usd')}>美元</button><button className={cny?'active':''} onClick={()=>setCurrency('cny')}>人民币视角</button></div>
            <label className="compare-toggle"><input type="checkbox" checked={depositOn} onChange={e=>setDepositOn(e.target.checked)}/><span/>定存对比</label>
            <div className="mode-switch"><button className={view==='value'?'active':''} onClick={()=>setView('value')}>金额</button><button className={view==='irr'?'active':''} onClick={()=>setView('irr')}>年化 IRR</button></div>
          </div>
        </div>
        <div className="chart-legend"><span className="guaranteed">保证现金价值</span><span className="illustrated">{scenario!==100?'模拟总现金价值':'演示总现金价值'}</span>{depositOn&&<span className="deposit">{depositLabel}</span>}{view==='value'&&<span className="principal">投入本金</span>}</div>
        <WealthChart option={option} onSelect={setYear}/>
        <div className="timeline"><div className="slider-row"><span>1</span><input aria-label="选择保单年度" type="range" min="0" max={years.length-1} value={years.indexOf(year)} onChange={e=>setYear(years[+e.target.value])}/><span>20</span></div><div className="quick-years">{quick.map(y=><button key={y} className={year===y?'active':''} onClick={()=>setYear(y)}>{y}年{y===5&&<em>4.35%</em>}</button>)}</div></div>

        <div className="explain-row">
          <div className="composition"><div className="section-label"><span>利益构成 · 第 {year} 年</span><b>{custom?'自定义情景':'原始利益演示'}</b></div><div className="composition-bar"><span style={{width:`${total?point.guaranteed/total*100:100}%`}}/><i/></div><div className="composition-values"><div><i className="guaranteed"/><span>保证现金价值</span><b>USD {money(point.guaranteed)}</b></div><div><i className="non-guaranteed"/><span>非保证利益</span><b>USD {money(nonGuaranteed)}</b></div></div></div>
          <div className="context">{year===1?<><b className="warning">第 1 年 · 封闭期提示</b><p>现金价值低于投入本金。实际退保及领取条件须以正式合同确认，不能承诺可按此现金价值退保。</p></>:year===2?<><b>第 2 年 · 保证价值高于投入</b><p>仅表示按当前演示数据保证现金价值超过实际投入，不代表或承诺实际退保条件。</p></>:year===5?<><b>第 5 年 · 保证年化 IRR 约4.35%</b><p>按优惠后实际投入与第5年保证现金价值计算，并非每年派发4.35%利息；实际退保条件以合同为准。</p></>:<><b>{gain>=0?'当前价值高于投入本金':'当前价值低于投入本金'}</b><p>保证与非保证利益已分开列示；实际退保、领取及流动性安排以正式合同为准。</p></>}</div>
          {depositOn&&<div className="deposit-summary"><span>{depositLabel}</span><b>{currencyLabel} {displayMoney(depositValueAtYear)}</b><p>{rate.toFixed(1)}% 假设年利率 · {depositBasis}</p></div>}
        </div>
      </section>

      <section className="currency-case" aria-labelledby="fx-heading">
        <div className="case-heading">
          <div><h2 id="fx-heading">人民币汇率敏感性分析</h2><p>方案 {plan.id} · 实际投入 USD {money(plan.paid)} · 第 {year} 年保证现金价值 USD {money(point.guaranteed)}</p></div>
          <label>持有期限 <select value={year} onChange={event=>setYear(Number(event.target.value))}>
            {years.map(year=><option key={year} value={year}>第 {year} 年</option>)}
          </select></label>
        </div>
        <div className="fx-controls">
          <label>投保汇率（人民币／美元）
            <input type="number" min="0.01" step="0.01" value={entryInput} onChange={event=>setEntryInput(event.target.value)} onBlur={()=>{if(!validEntry)setEntryInput('7.20')}}/>
            {!validEntry&&<small>请输入正数，当前按 7.20 计算。</small>}
          </label>
          <label>未来汇率 <b>{futureFx.toFixed(2)}</b>
            <input type="range" min="5" max="9" step="0.05" value={futureFx} onChange={event=>setFutureFx(Number(event.target.value))}/>
          </label>
          <label>人民币定存假设年利率 <b>{mainlandRate.toFixed(1)}%</b>
            <input type="range" min="0" max="5" step="0.1" value={mainlandRate} onChange={event=>setMainlandRate(Number(event.target.value))}/>
          </label>
        </div>
        <div className="fx-presets" aria-label="未来汇率快捷情景">
          {[6.5,7.2,8].map(fx=><button key={fx} type="button" aria-pressed={futureFx===fx} onClick={()=>setFutureFx(fx)}>{fx.toFixed(2)}</button>)}
        </div>
        <div className="fx-results">
          <div><span>人民币等值投入</span><strong>¥{money(caseInitial)}</strong></div>
          <div><span>{custom?'模拟':'演示'}人民币等值现金价值</span><strong>¥{money(caseTotal)}</strong></div>
          <div><span>人民币累计盈亏</span><strong className={caseTotal<caseInitial?'loss':''}>{caseTotal<caseInitial?'−':'+'}¥{money(Math.abs(caseTotal-caseInitial))}</strong></div>
          <div><span>{custom?'模拟':'演示'}人民币口径 IRR</span><strong>{percent(irr(caseTotal,caseInitial,year))}</strong><small>保证价值对应 {percent(irr(caseGuaranteed,caseInitial,year))}</small></div>
        </div>
        <div className="fx-bars" aria-label="同期人民币等值比较">
          {comparison.map(item=><div className="fx-bar" key={item.label}>
            <span>{item.label}</span><b>¥{money(item.value)}</b>
            <div className="fx-track" aria-hidden="true"><i style={{width:`${item.value/barMaximum*100}%`,background:item.color}}/></div>
          </div>)}
        </div>
        <div className="fx-thresholds">
          <div><span>保本汇率</span><strong>{(caseInitial/point.guaranteed).toFixed(3)}</strong></div>
          <div><span>追平定存汇率</span><strong>{(caseDeposit/point.guaranteed).toFixed(3)}</strong></div>
          <div className="fx-basis">按保证现金价值计算 · 人民币／美元</div>
        </div>
        <div className="fx-gap">
          <span>较同期人民币定存</span>
          <div><small>{caseGuaranteed===caseTotal?`保证价值与${custom?'模拟':'演示'}总价值`:'保证价值'}</small><strong className={guaranteedGap<0?'loss':''}>{formatGap(guaranteedGap)}</strong></div>
          {caseGuaranteed!==caseTotal&&<div><small>{custom?'模拟总价值':'演示总价值'}</small><strong className={totalGap<0?'loss':''}>{formatGap(totalGap)}</strong></div>}
        </div>
        <p className="fx-note">人民币定存按同等本金及假设利率复利滚存。汇率和利率均为假设，未计兑换价差及手续费。保险与定存的流动性和风险不同，实际保单利益以正式保单及官方利益说明文件为准。</p>
      </section>
      {hasNonGuaranteed&&<details className="currency-case sensitivity">
        <summary>非保证利益敏感性分析</summary>
        <p>第 {year} 年 · 模拟总价值 = 保证现金价值 + 原始演示非保证利益 × 假设比例。</p>
        <label>假设计入非保证利益 <b>{scenario}%</b>
          <input type="range" min="0" max="100" value={scenario} onChange={event=>setScenario(Number(event.target.value))}/>
        </label>
        <p>原始演示非保证利益 USD {money(point.total-point.guaranteed)} · 模拟现金价值 <b>USD {money(total)}</b> · 模拟美元 IRR <b>{percent(irr(total,plan.paid,year))}</b></p>
        <small>该比例仅用于模拟非保证利益金额。</small>
      </details>}

      <section className="details">
        <button className="details-toggle" onClick={()=>setTableOpen(!tableOpen)}><span><b>完整利益演示表</b><small>仅展示计划书已提供的 12 个保单年度</small></span><ChevronDown className={tableOpen?'open':''}/></button>
        {tableOpen&&<div className="table-wrap" role="region" aria-label="完整利益演示表，可左右滑动查看" tabIndex={0}><table><thead><tr><th>保单年度</th><th>对应年龄</th><th>保证现金价值</th><th>非保证利益</th><th>{scenario!==100?'情景总价值':'演示总现金价值'}</th><th>保证 IRR</th><th>{scenario!==100?'情景 IRR':'演示 IRR'}</th><th>累计盈亏</th></tr></thead><tbody>{plan.benefits.map(p=>{const t=scenarioValue(p.guaranteed,p.total,scenario/100);return <tr key={p.year} onClick={()=>{setYear(p.year);scrollTo({top:0,behavior:'smooth'})}}><td>{p.year}</td><td>{plan.age+p.year} 岁</td><td>{money(p.guaranteed,unit==='wan')}</td><td>{money(t-p.guaranteed,unit==='wan')}</td><td>{money(t,unit==='wan')}</td><td>{p.year===1?'封闭期':percent(irr(p.guaranteed,plan.paid,p.year))}</td><td>{p.year===1?'封闭期':percent(irr(t,plan.paid,p.year))}</td><td className={t<plan.paid?'loss':''}>{t>=plan.paid?'+':''}{money(t-plan.paid,unit==='wan')}</td></tr>})}</tbody></table></div>}
        <div className="compliance"><p><b>重要说明</b>　<sup>1</sup>第5年4.35%为按优惠后实际投入与第5年保证现金价值计算的年化 IRR，并非每年派息。非保证利益并非保证收益；6%优惠仅为当前示例。</p><p>人民币金额为汇率情景换算，实际结果还可能受银行买卖价差、费用及兑换安排影响。数据未补造缺失年度或推测20年后利益，正式对客使用前须核对官方计划书、合同及公司合规要求。</p></div>
      </section>
    </main>

    {settings&&<><div className="scrim" onClick={()=>setSettings(false)}/><aside className="drawer"><div className="drawer-head"><div><span>高级设置</span><p>默认值为原始利益演示</p></div><button onClick={()=>setSettings(false)}><X/></button></div>
      <div className="setting-section"><label className="check"><input type="checkbox" checked={depositOn} onChange={e=>setDepositOn(e.target.checked)}/>显示定存模拟</label><div className="field"><span>对比市场</span><select value={market} onChange={e=>setMarket(e.target.value as any)}><option value="mainland">内地定存</option><option value="hk">香港定存</option></select></div><label>内地假设年利率 <b>{mainlandRate.toFixed(1)}%</b></label><input type="range" min="0" max="5" step="0.1" value={mainlandRate} onChange={e=>setMainlandRate(+e.target.value)}/><label>香港假设年利率 <b>{hkRate.toFixed(1)}%</b></label><input type="range" min="0" max="5" step="0.1" value={hkRate} onChange={e=>setHkRate(+e.target.value)}/><p>以优惠后实际投入为本金，假设固定利率逐年复利滚存，并非实际报价。</p></div>
      <div className="setting-section"><div className="field"><span>计价视角</span><select value={currency} onChange={e=>setCurrency(e.target.value as any)}><option value="usd">美元 USD</option><option value="cny">人民币 CNY</option></select></div><div className="field"><span>金额单位</span><select value={unit} onChange={e=>setUnit(e.target.value as any)}><option value="usd">元</option><option value="wan">万元</option></select></div></div>
      <div className="setting-section methodology"><b>原始数据与计算口径</b><p>美元 IRR = (美元现金价值 ÷ 实际美元投入)^(1 ÷ 年度) − 1</p><p>人民币 IRR = [(美元现金价值 × 未来汇率) ÷ (美元投入 × 投保时汇率)]^(1 ÷ 年度) − 1</p><p>情景价值 = 保证价值 + 非保证利益 × 情景比例</p></div>
    </aside></>}
  </div>
}
