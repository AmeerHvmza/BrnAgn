const ADJECTIVES = [
  'Quiet', 'Bright', 'Steady', 'Bold', 'Calm', 'Swift', 'Gentle', 'Brave',
  'Sunny', 'Mighty', 'Lucky', 'Clever', 'Fierce', 'Cozy', 'Vivid', 'Nimble',
];

const ANIMALS = [
  'Otter', 'Falcon', 'Panda', 'Wolf', 'Fox', 'Heron', 'Tiger', 'Sparrow',
  'Koala', 'Lynx', 'Raven', 'Dolphin', 'Badger', 'Hawk', 'Rabbit', 'Bison',
];

/** e.g. "QuietOtter42". Uniqueness against existing handles is enforced by the caller (retry on conflict). */
export function generateCommunityHandle(): string {
  const adjective = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const animal = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
  const number = Math.floor(Math.random() * 90) + 10; // 2-digit number
  return `${adjective}${animal}${number}`;
}
