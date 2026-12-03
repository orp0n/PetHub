export function getSpeciesSearchType(query) {
  const term = query.trim().toLowerCase();
  if (['dog', 'dogs', 'puppy', 'puppies'].includes(term)) return 'Dogs';
  if (['cat', 'cats', 'kitten', 'kittens'].includes(term)) return 'Cats';
  if (
    ['rabbit', 'rabbits', 'bunny', 'bunnies', 'bird', 'birds', 'fish', 'other', 'others'].includes(
      term
    )
  ) {
    return 'Others';
  }
  if (['animal', 'animals', 'pet', 'pets'].includes(term)) return 'All';
  return null;
}
