/** A source of uniform random numbers in [0, 1), interchangeable with Math.random. */
export type Rng = () => number;

/**
 * Gets random integer between min (inclusive) and max (inclusive)
 * @param min - Minimum value (inclusive)
 * @param max - Maximum value (inclusive)
 * @param rng - Random source to draw from
 * @returns Random integer between min and max
 */
export function randomInt(min: number, max: number, rng: Rng = Math.random): number {
  return Math.floor(rng() * (Math.floor(max) - Math.ceil(min) + 1) + Math.ceil(min));
}

/**
 * Shuffles array in place using Fisher-Yates algorithm
 * @param array - Array to shuffle
 * @param rng - Random source to draw from
 * @returns New shuffled array
 */
export function shuffle<T>(array: readonly T[], rng: Rng = Math.random): T[] {
  const arrayCopy = array.slice(0);
  for (let i = arrayCopy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const temp = arrayCopy[i]!;
    arrayCopy[i] = arrayCopy[j]!;
    arrayCopy[j] = temp;
  }
  return arrayCopy;
}

/**
 * Samples elements from array without replacement
 * @param array - Array to sample from
 * @param sampleSize - Number of elements to sample
 * @param rng - Random source to draw from
 * @returns Array of sampled elements
 */
export function sampleWithoutReplacement<T>(
  array: readonly T[],
  sampleSize: number,
  rng: Rng = Math.random,
): T[] {
  if (sampleSize > array.length) {
    console.error("sample size larger than array length");
  }
  return shuffle(array, rng).slice(0, sampleSize);
}

/**
 * Samples elements from array with replacement, optionally using weights
 * @param array - Array to sample from
 * @param sampleSize - Number of elements to sample
 * @param weights - Optional array of weights for weighted sampling
 * @param rng - Random source to draw from
 * @returns Array of sampled elements
 */
export function sampleWithReplacement<T>(
  array: readonly T[],
  sampleSize: number,
  weights: readonly number[] | undefined = undefined,
  rng: Rng = Math.random,
): T[] {
  // if weights are not provided, normal sample with replacement
  if (!weights) {
    const sample: T[] = [];
    let s = sampleSize;
    while (s > 0) {
      sample.push(array[randomInt(0, array.length - 1, rng)]!);
      s -= 1;
    }
    return sample;
  }

  // if weights are provided, sample with replacement with weights
  // normalize weights array -- get sum of all weights
  const sumOfWeights = weights.reduce((a, b) => a + b, 0);
  // divide each weight by the sum of all weights
  const normalizedWeights = weights.map((weight) => weight / sumOfWeights);

  const sample: T[] = [];
  let s = sampleSize;
  while (s > 0) {
    const random = rng();
    let i = 0;
    let sum = normalizedWeights[i] ?? 0;
    while (random > sum) {
      i += 1;
      sum += normalizedWeights[i] ?? 0;
    }
    sample.push(array[i]!);
    s -= 1;
  }
  return sample;
}

/**
 * Computes Cartesian product of input arrays
 * @param arr - Arrays to compute product of
 * @returns Array containing all combinations
 */
export function expandProduct(...arr: unknown[][]): unknown[][] {
  // get length of each sub array in arr
  const lengths = arr.map((x) => x.length);
  // get product of lengths
  const product = lengths.reduce((a, b) => a * b, 1);
  if (product > 1000) {
    console.warn("That's a whole lot of combinations! Are you sure you want to do that?");
  }
  return arr.reduce((a, b) => a.flatMap((d) => b.map((e) => [d, e].flat()))) as unknown[][];
}

/** A value drawn by one of the fakers, tagged so trial renderers can tell it from real data. */
export interface FakeValue<T = number> {
  val: T;
  type: "fake";
}

/**
 * Builds the collection of functions for generating random values from different distributions
 * @param rng - Random source every faker draws from
 * @returns The faker object
 */
export function createFakerDistributions(rng: Rng = Math.random) {
  const faker = {
    /**
     * Generates random number from normal distribution
     * @param mean - Mean of distribution
     * @param sd - Standard deviation of distribution
     * @returns Object containing random value and type
     */
    rnorm: (mean: number, sd: number): FakeValue => {
      let u = 0,
        v = 0;
      while (u === 0) u = rng();
      while (v === 0) v = rng();
      return {
        val: mean + sd * Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v),
        type: "fake",
      };
    },

    /**
     * Generates random number from uniform distribution
     * @param min - Minimum value
     * @param max - Maximum value
     * @returns Object containing random value and type
     */
    runif: (min: number, max: number): FakeValue => ({
      val: rng() * (max - min) + min,
      type: "fake",
    }),

    /**
     * Generates random number from binomial distribution
     * @param n - Number of trials
     * @param p - Probability of success
     * @returns Object containing random value and type
     */
    rbinom: (n: number, p: number): FakeValue => ({
      val: Array(n)
        .fill(0)
        .reduce((acc: number) => acc + (rng() < p ? 1 : 0), 0),
      type: "fake",
    }),

    /**
     * Generates random number from ex-Gaussian distribution
     * @param mu - Mean of normal component
     * @param sigma - Standard deviation of normal component
     * @param tau - Rate parameter of exponential component
     * @returns Object containing random value and type
     */
    rexGaussian: (mu: number, sigma: number, tau: number): FakeValue => {
      const x = faker.rnorm(0, 1).val;
      const z = faker.runif(0, 1).val;
      return {
        val: mu + sigma * x + tau * -Math.log(z),
        type: "fake",
      };
    },

    /**
     * Randomly selects an element from an array of options
     * @param options - Array of options to choose from
     * @returns Object containing selected value and type
     * @throws {Error} If options array is empty or not an array
     */
    rchoice: <T>(options: readonly T[]): FakeValue<T> => {
      if (!Array.isArray(options) || options.length === 0) {
        throw new Error("rchoice requires a non-empty array of options");
      }
      const index = Math.floor(rng() * options.length);
      return {
        val: options[index]!,
        type: "fake",
      };
    },

    /**
     * Evaluates any function values in a trial object
     * @param trial - Trial object potentially containing function values
     * @returns Trial object with functions evaluated
     */
    render: (trial: Record<string, unknown>): Record<string, unknown> => {
      for (const [key, value] of Object.entries(trial)) {
        if (typeof value === "function") {
          trial[key] = (value as () => unknown)();
        }
      }
      return trial;
    },
  };
  return faker;
}

/**
 * Collection of functions for generating random values from different distributions,
 * drawing from the global random source
 * @namespace
 */
export const fakerDistributions = createFakerDistributions();
