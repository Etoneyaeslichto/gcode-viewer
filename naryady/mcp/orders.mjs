import { z } from 'zod';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const day = z.iso.date();
const amount = z.number().finite().min(-1e12).max(1e12);
export const snapshot = z.strictObject({
  rows: z.array(z.strictObject({
    month, half: z.enum(['a','p']), day: day.nullable(),
    quantity: amount, gross: amount, net: amount, bonus: amount
  })),
  payroll: z.array(z.strictObject({
    month, advance: amount, second: amount, net: amount, earnedBonus: amount,
    previousBonus: amount.nullable(), manual: z.boolean(), total: amount
  }))
});
const period = {
  from: day.describe('Первый день включительно, YYYY-MM-DD'),
  to: day.describe('Последний день включительно, YYYY-MM-DD')
};
const rub = value => Math.round(value * 100) / 100;
function displayRow(row) {
  return {...row,gross:rub(row.gross),net:rub(row.net),bonus:rub(row.bonus)};
}
function totals(rows) {
  const sum = name => rows.reduce((total,row) => total + row[name],0);
  const net = sum('net'), bonus = sum('bonus');
  return {batches: rows.length, gross: rub(sum('gross')), net: rub(net),
    earnedBonus: rub(bonus), earnedWithBonus: rub(net + bonus)};
}

export function createServer(load) {
  const server = new McpServer({name:'naryady',version:'1.0.0'}, {
    instructions:'Данные в рублях. Наряд здесь означает партию. Указывай время снимка и ограничения. Начисления за работу и выплаты различаются. Никогда не считай отсутствие данных нулём.'
  });
  function register(name,description,inputSchema,query) {
    server.registerTool(name,{description,inputSchema,
      annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false}
    },async args => {
      const current = load();
      const result = current ? {
        snapshotAt:new Date(current.revision).toISOString(),
        syncedAt:new Date(current.received).toISOString(),
        status:Date.now()-current.revision > 86400000 ? 'Снимок старше суток, запросите синхронизацию' : 'Последний снимок'
      } : {status:'Синхронизаций ещё не было'};
      if (current && query && Date.now()-current.revision <= 86400000) {
        const rows = current.rows.map((row,index)=>({...row,id:current.revision+'-'+index}));
        if (args.from > args.to) result.error = 'Начало периода позже конца';
        else {
          const selected = rows.filter(row=>row.day && row.day>=args.from && row.day<=args.to);
          if (args.from) {
            result.undatedExcluded = rows.filter(row=>!row.day).length;
            if (!selected.length) result.status = 'За период нет датированных записей';
          }
          if (!args.from || selected.length) result.data = query(args,selected,current,rows);
        }
      }
      return {content:[{type:'text',text:JSON.stringify(result)}]};
    });
  }
  register('last_update','Время формирования снимка на Android и получения сервером, UTC',{});
  register('list_orders','Партии по дате работы. ID действуют в пределах снимка. a — аванс, p — получка.',
    {...period,offset:z.number().int().nonnegative().default(0)},({offset},rows)=>({
      count:rows.length,items:rows.slice(offset,offset+50).map(displayRow)
    }));
  register('get_order','Партия по ID из list_orders',{id:z.string().max(48)},
    ({id},_,current,rows)=>{
      const row = rows.find(row=>row.id===id);
      return row ? displayRow(row) : 'Партия не найдена. Обновите список';
    });
  register('earnings','Заработок за день, неделю, месяц или диапазон по датам работы, с начисленной премией после налога. Для дня from=to.',
    period,(_,rows)=>totals(rows));
  register('order_counts','Число записанных партий. Статус закрытия в приложении отсутствует.',
    period,(_,rows)=>({batches:rows.length,closed:null,open:null,reason:'Статус закрытия не ведётся'}));
  register('daily_average','Средний заработок с премией по уникальным датам записанных работ.',
    period,(_,rows)=>{
      const days = new Set(rows.map(row=>row.day)).size;
      return {days,average:rub(rows.reduce((total,row)=>total+row.net+row.bonus,0)/days)};
    });
  register('payroll','Оценка выплат за расчётный месяц YYYY-MM, включая недатированные партии. advance и second после налога, total с прошлой премией, earnedBonus перейдёт в следующий месяц.',
    {month},({month},_,current)=>{
      const entry = current.payroll.find(pay=>pay.month===month);
      if (!entry) return 'Нет данных за расчётный месяц';
      const pay = Object.fromEntries(Object.entries(entry).map(([k,v])=>[k,typeof v==='number'?rub(v):v]));
      if (entry.previousBonus===null) pay.warning='Прошлая премия неизвестна, итог без неё';
      if (!current.rows.some(row=>row.month===month)) return {previousBonus:pay.previousBonus,warning:'Есть только перенос премии, нет партий за месяц'};
      return pay;
    });
  register('financial_stats','Сводка начислений по датам работы. Расходы, остатки и фактические переводы не ведутся.',
    period,(_,rows)=>({...totals(rows),workingDays:new Set(rows.map(row=>row.day)).size,
      unavailable:['расходы','остаток','фактические выплаты']}));
  return server;
}
