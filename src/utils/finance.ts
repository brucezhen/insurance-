export const irr = (end:number, principal:number, year:number) => end > 0 && principal > 0 ? Math.pow(end/principal,1/year)-1 : 0
export const depositValue = (principal:number, rate:number, year:number) => principal*Math.pow(1+rate,year)
export const scenarioValue = (guaranteed:number,total:number,ratio:number) => guaranteed+(total-guaranteed)*ratio
export const money = (value:number,compact=false) => compact ? `${(value/10000).toFixed(2)} 万` : new Intl.NumberFormat('en-US',{maximumFractionDigits:0}).format(Math.round(value))
export const percent = (value:number,digits=2) => `${(value*100).toFixed(digits)}%`
