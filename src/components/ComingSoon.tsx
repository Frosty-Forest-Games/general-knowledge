import styles from './ComingSoon.module.css'

interface Props {
  title: string
  lead: string
  items: string[]
  phase: number
}

/** A calm placeholder for a screen that will be built in a later phase. */
export function ComingSoon({ title, lead, items, phase }: Props) {
  return (
    <section>
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.lead}>{lead}</p>
      <div className={styles.card}>
        <ul className={styles.list}>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className={styles.phase}>Arrives in phase {phase}</p>
      </div>
    </section>
  )
}
