import { ComingSoon } from '../../../components/ComingSoon'

export function QuizPage() {
  return (
    <ComingSoon
      title="Quiz Yourself"
      lead="Think of the answer, then tap the card to check. No scores, just flip and next."
      items={[
        'Capitals, flags, coats of arms, native names and more',
        'The whole world, one region, or your favourites',
        'Mixed mode with every question type',
        'Flag Gallery for calm browsing',
      ]}
      phase={7}
    />
  )
}
