import { useEffect, useMemo, useRef, useState } from 'react'
import * as echarts from 'echarts'
import { ChevronDown, Expand, Settings2, X } from 'lucide-react'
import { product } from './data/products'
import { depositValue, irr, money, percent, scenarioValue } from './utils/finance'

const P={ink:'#172B3A',muted:'#737C85',gold:'#B39A65',blue:'#54748A',deposit:'#92999E',line:'#E5E3DE'}
const years=[1,2,3,4,5,6,7,8,9,10,15,20], quick=[1,2,5,10,15,20]

function WealthChart({option,onSelect}:{option:echarts.EChartsOption,onSelect:(year:number)=>void}){
  const el=useRef<HTMLDivElement>(null)
  useEffect(()=>{if(!el.current)return;const chart=echarts.init(el.current);chart.setOption(option);chart.on('click',p=>{const y=Number((p.value as number[])?.[0]);if(years.includes(y))onSelect(y)});const ro=new ResizeObserver(()=>chart.resize());ro.observe(el.current);return()=>{ro.disconnect();chart.dispose()}},[option,onSelect])
  return <div className="wealth-chart" ref={el}/>
}

export default function App(){
  const [planId,setPlanId]=useState('A'),[year,setYear]=useState(20),[view,setView]=useState<'value'|'irr'>('value')
  const [scenario,setScenario]=useState(100),[depositOn,setDepositOn]=useState(false),[market,setMarket]=useState<'mainland'|'hk'>('mainland')
  const [mainlandRate,setMainlandRate]=useState(1.5),[hkRate,setHkRate]=useState(3),[currency,setCurrency]=useState<'usd'|'cny'>('usd')
  const [futureFx,setFutureFx]=useState(7.2),[unit,setUnit]=useState<'usd'|'wan'>('usd'),[settings,setSettings]=useState(false),[tableOpen,setTableOpen]=useState(false)
  const plan=product.plans.find(p=>p.id===planId)!, point=plan.benefits.find(p=>p.year===year)!, rate=market==='mainland'?mainlandRate:hkRate
  const total=scenarioValue(point.guaranteed,point.total,scenario/100), nonGuaranteed=total-point.guaranteed, deposit=depositValue(plan.paid,rate/100,year), custom=scenario!==100
  const displayMoney=(v:number)=>money(currency==='cny'?v*futureFx:v,unit==='wan'), currencyLabel=currency==='cny'?'CNY':'USD', loss=total-plan.paid

  const option=useMemo<echarts.EChartsOption>(()=>{
    const cv=(v:number)=>currency==='cny'?v*futureFx:v, val=(v:number,y:number)=>view==='irr'?irr(v,plan.paid,y)*100:cv(v)
    const g=plan.benefits.map(p=>[p.year,val(p.guaranteed,p.year)]), t=plan.benefits.map(p=>[p.year,val(scenarioValue(p.guaranteed,p.total,scenario/100),p.year)])
    const band=plan.benefits.map(p=>[p.year,view==='irr'?val(scenarioValue(p.guaranteed,p.total,scenario/100),p.year)-val(p.guaranteed,p.year):cv(scenarioValue(p.guaranteed,p.total,scenario/100)-p.guaranteed)])
    const bank=plan.benefits.map(p=>[p.year,val(depositValue(plan.paid,rate/100,p.year),p.year)])
    const line={type:'line' as const,smooth:.2,symbol:'circle',symbolSize:5,showSymbol:false,connectNulls:false,emphasis:{focus:'series' as const}}
    const series:any[]=[
      {name:'_base',type:'line',stack:'benefit',data:g,symbol:'none',lineStyle:{opacity:0},areaStyle:{opacity:0},silent:true},
      {name:'_band',type:'line',stack:'benefit',data:band,symbol:'none',lineStyle:{opacity:0},areaStyle:{color:'rgba(179,154,101,.18)'},silent:true},
      {...line,name:'保证现金价值',data:g,lineStyle:{color:P.blue,width:2.2},itemStyle:{color:P.blue}},
      {...line,name:custom?`自定义情景 ${scenario}%`:'演示总现金价值',data:t,lineStyle:{color:P.gold,width:2.4},itemStyle:{color:P.gold},markLine:view==='value'?{silent:true,symbol:'none',lineStyle:{color:'#B6B9BA',width:1,type:'dashed'},label:{show:true,formatter:'投入本金',color:P.muted,fontSize:11,position:'insideEndTop'},data:[{yAxis:cv(plan.paid)}]}:undefined}
    ]
    if(depositOn)series.push({...line,name:`${market==='mainland'?'内地':'香港'}定存 ${rate.toFixed(1)}%`,data:bank,lineStyle:{color:P.deposit,width:1.5,type:'dashed'},itemStyle:{color:P.deposit}})
    return {animationDuration:420,grid:{left:64,right:28,top:34,bottom:42},legend:{show:false},tooltip:{trigger:'axis',confine:true,backgroundColor:'#fff',borderColor:P.line,borderWidth:1,padding:0,extraCssText:'box-shadow:none;border-radius:4px;',formatter:(items:any)=>{const list=(Array.isArray(items)?items:[]).filter((x:any)=>!String(x.seriesName).startsWith('_'));if(!list.length)return '';return `<div class="chart-tip"><span>第 ${list[0].value[0]} 保单年度</span>${list.map((x:any)=>`<div><i style="background:${x.color}"></i>${x.seriesName}<b>${view==='irr'?Number(x.value[1]).toFixed(2)+'%':currencyLabel+' '+money(Number(x.value[1]),unit==='wan')}</b></div>`).join('')}</div>`}},xAxis:{type:'value',min:1,max:20,interval:1,axisLine:{lineStyle:{color:'#CDD0D0'}},axisTick:{show:false},axisLabel:{color:P.muted,fontSize:11,formatter:(v:number)=>quick.includes(v)?`${v}年`:''},splitLine:{show:false}},yAxis:{type:'value',scale:true,axisLine:{show:false},axisTick:{show:false},axisLabel:{color:P.muted,fontSize:11,formatter:(v:number)=>view==='irr'?`${v.toFixed(0)}%`:`${v>=10000?(v/10000).toFixed(0)+'万':v}`},splitLine:{lineStyle:{color:'#EBE9E5'}}},series}
  },[plan,scenario,depositOn,market,rate,view,currency,futureFx,unit,currencyLabel,custom])

  return <div className="app-shell">
    <header className="topbar">
      <div className="identity"><span>WEALTH PLANNING</span><div><h1>智选储蓄保</h1><p>20年保障期&nbsp; / &nbsp;美元保单&nbsp; / &nbsp;趸缴</p></div></div>
      <div className="top-actions"><button className="product-select" disabled>智选储蓄保 <ChevronDown/></button><div className="plan-switch">{product.plans.map(p=><button key={p.id} className={planId===p.id?'active':''} onClick={()=>{setPlanId(p.id);setYear(20)}}>{p.label.replace('美元','')}</button>)}</div><button className="utility" onClick={()=>document.documentElement.requestFullscreen?.()}><Expand/>全屏</button><button className="utility" onClick={()=>setSettings(true)}><Settings2/>高级设置</button></div>
    </header>
    <main>
      <section className="metric-band">
        <div><label>实际投入本金</label><strong><small>USD</small>{money(plan.paid)}</strong><p>原始保费 {money(plan.premium)} · 示例优惠 {money(plan.premium-plan.paid)}</p></div>
        <div><label>{custom?'自定义情景价值':'演示总现金价值'} · 第 {year} 年</label><strong className="accent"><small>{currencyLabel}</small>{displayMoney(total)}</strong><p className={loss<0?'loss':''}>{loss>=0?`累计收益 ${displayMoney(loss)} · 本金 ${(total/plan.paid).toFixed(2)} 倍`:`较投入减少 ${displayMoney(Math.abs(loss))}`}</p></div>
        <div><label>保证年化 IRR</label><strong>{percent(irr(point.guaranteed,plan.paid,year))}</strong><p>仅基于保证现金价值</p></div>
        <div><label>{custom?'情景年化 IRR':'演示年化 IRR'}</label><strong>{percent(irr(total,plan.paid,year))}</strong><p>{custom?`非保证利益按 ${scenario}% 计`:'包含非保证利益'}</p></div>
      </section>
      <section className="workspace">
        <div className="chart-heading"><div><h2>现金价值进程</h2><p>第 {year} 保单年度 · 投保年龄 {plan.age} 岁 · 对应年龄 {plan.age+year} 岁</p></div><div className="chart-controls"><label className="compare-toggle"><input type="checkbox" checked={depositOn} onChange={e=>setDepositOn(e.target.checked)}/><span/>定存对比</label><div className="mode-switch"><button className={view==='value'?'active':''} onClick={()=>setView('value')}>金额</button><button className={view==='irr'?'active':''} onClick={()=>setView('irr')}>年化 IRR</button></div></div></div>
        <WealthChart option={option} onSelect={setYear}/>
        <div className="timeline"><div className="slider-row"><span>1</span><input aria-label="选择保单年度" type="range" min="0" max={years.length-1} value={years.indexOf(year)} onChange={e=>setYear(years[+e.target.value])}/><span>20</span></div><div className="quick-years">{quick.map(y=><button key={y} className={year===y?'active':''} onClick={()=>setYear(y)}>{y}年</button>)}</div></div>
        <div className="explain-row">
          <div className="composition"><div className="section-label"><span>利益构成 · 第 {year} 年</span><b>{custom?'自定义情景':'原始利益演示'}</b></div><div className="composition-bar"><span style={{width:`${total?point.guaranteed/total*100:100}%`}}/><i/></div><div className="composition-values"><div><i className="guaranteed"/><span>保证现金价值</span><b>USD {money(point.guaranteed)}</b></div><div><i className="non-guaranteed"/><span>非保证利益</span><b>USD {money(nonGuaranteed)}</b></div></div></div>
          <div className="context">{year===1?<><b className="warning">第 1 年 · 封闭期提示</b><p>现金价值低于投入本金。实际退保及领取条件须以正式合同确认，不能承诺可按此现金价值退保。</p></>:year===2?<><b>第 2 年 · 保证价值高于投入</b><p>仅表示按当前演示数据保证现金价值超过实际投入，不代表或承诺实际退保条件。</p></>:<><b>{loss>=0?'当前价值高于投入本金':'当前价值低于投入本金'}</b><p>保证与非保证利益已分开列示；实际退保、领取及流动性安排以正式合同为准。</p></>}</div>
          {depositOn&&<div className="deposit-summary"><span>{market==='mainland'?'内地':'香港'}定存模拟</span><b>{currencyLabel} {displayMoney(deposit)}</b><p>{rate.toFixed(1)}% 固定年利率滚存 · 同等投入本金</p></div>}
        </div>
      </section>
      <section className="details"><button className="details-toggle" onClick={()=>setTableOpen(!tableOpen)}><span><b>完整利益演示表</b><small>仅展示计划书已提供的 12 个保单年度</small></span><ChevronDown className={tableOpen?'open':''}/></button>{tableOpen&&<div className="table-wrap"><table><thead><tr><th>保单年度</th><th>对应年龄</th><th>保证现金价值</th><th>非保证利益</th><th>{custom?'情景总价值':'演示总现金价值'}</th><th>保证 IRR</th><th>{custom?'情景 IRR':'演示 IRR'}</th><th>累计盈亏</th></tr></thead><tbody>{plan.benefits.map(p=>{const t=scenarioValue(p.guaranteed,p.total,scenario/100);return <tr key={p.year} onClick={()=>{setYear(p.year);scrollTo({top:0,behavior:'smooth'})}}><td>{p.year}</td><td>{plan.age+p.year} 岁</td><td>{money(p.guaranteed,unit==='wan')}</td><td>{money(t-p.guaranteed,unit==='wan')}</td><td>{money(t,unit==='wan')}</td><td>{percent(irr(p.guaranteed,plan.paid,p.year))}</td><td>{percent(irr(t,plan.paid,p.year))}</td><td className={t<plan.paid?'loss':''}>{t>=plan.paid?'+':''}{money(t-plan.paid,unit==='wan')}</td></tr>})}</tbody></table></div>}<div className="compliance"><p><b>重要说明</b>　非保证利益并非保证收益。6% 优惠仅为当前示例，不代表未来一定适用。定存为模拟参数，并非银行实际报价。保险不等同于银行存款，早期退保可能损失本金。</p><p>数据仅包含第 1–10、15、20 年，未补造缺失年度或推测 20 年后的利益。正式对客使用前须核对官方计划书、合同及所属公司合规要求。</p></div></section>
    </main>
    {settings&&<><div className="scrim" onClick={()=>setSettings(false)}/><aside className="drawer"><div className="drawer-head"><div><span>高级设置</span><p>默认值为原始利益演示</p></div><button onClick={()=>setSettings(false)}><X/></button></div>
      <div className="setting-section"><label>非保证利益情景 <b>{scenario}%</b></label><input type="range" min="0" max="100" value={scenario} onChange={e=>setScenario(+e.target.value)}/><div className="preset">{[0,25,50,75,100].map(n=><button key={n} className={scenario===n?'active':''} onClick={()=>setScenario(n)}>{n}%</button>)}</div><p>自定义敏感性分析，不代表保险公司的实际分红实现率预测。</p></div>
      <div className="setting-section"><label className="check"><input type="checkbox" checked={depositOn} onChange={e=>setDepositOn(e.target.checked)}/>显示定存模拟</label><div className="field"><span>对比市场</span><select value={market} onChange={e=>setMarket(e.target.value as any)}><option value="mainland">内地定存</option><option value="hk">香港定存</option></select></div><label>内地假设年利率 <b>{mainlandRate.toFixed(1)}%</b></label><input type="range" min="0" max="5" step="0.1" value={mainlandRate} onChange={e=>setMainlandRate(+e.target.value)}/><label>香港假设年利率 <b>{hkRate.toFixed(1)}%</b></label><input type="range" min="0" max="5" step="0.1" value={hkRate} onChange={e=>setHkRate(+e.target.value)}/><p>以优惠后实际投入为本金，假设固定利率逐年复利滚存，并非实际报价。</p></div>
      <div className="setting-section"><div className="field"><span>统一显示币种</span><select value={currency} onChange={e=>setCurrency(e.target.value as any)}><option value="usd">美元 USD</option><option value="cny">人民币 CNY</option></select></div>{currency==='cny'&&<><label>未来汇率（USD/CNY）<b>{futureFx.toFixed(2)}</b></label><input type="range" min="6" max="8.5" step="0.05" value={futureFx} onChange={e=>setFutureFx(+e.target.value)}/><p>所有比较结果统一按该汇率折算。汇率仅为情景假设。</p></>}<div className="field"><span>金额单位</span><select value={unit} onChange={e=>setUnit(e.target.value as any)}><option value="usd">元</option><option value="wan">万元</option></select></div></div>
      <div className="setting-section methodology"><b>原始数据与计算口径</b><p>IRR = (期末现金价值 ÷ 实际投入)^(1 ÷ 保单年度) − 1</p><p>非保证利益 = 总现金价值 − 保证现金价值</p><p>情景价值 = 保证价值 + 非保证利益 × 情景比例</p></div>
    </aside></>}
  </div>
}
