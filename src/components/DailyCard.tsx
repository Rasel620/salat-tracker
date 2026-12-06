import { dailyEntry } from '../lib/dailyContent'
import Icon from './Icon'

/** আজকের হাদিস / আয়াত — small card on the Namaz tab. Bangla translation
 *  only (no Arabic text, per the standing rule), rotates daily. */
export default function DailyCard() {
  const entry = dailyEntry()
  return (
    <section className="card daily-card" aria-label={`আজকের ${entry.kind}`}>
      <div className="daily-head">
        <span className="daily-badge"><Icon name="sparkles" size={15} /> আজকের {entry.kind}</span>
      </div>
      <p className="daily-text">“{entry.text}”</p>
      <div className="daily-source">— {entry.source}</div>
    </section>
  )
}
