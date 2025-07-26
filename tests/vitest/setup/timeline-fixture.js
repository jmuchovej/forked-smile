/**
 * Stand-in for the generated `#build/smile/timeline` module under the root
 * Vitest run: three static pages under the route names the composable tests
 * have always used.
 */
export const experimentName = "fixture";

export const entries = [
  {
    index: 0,
    smileId: "1",
    routeName: "welcome_anonymous",
    path: "/",
    params: {},
    page: "01.welcome.vue",
    isDynamic: false,
  },
  {
    index: 1,
    smileId: "2",
    routeName: "landing",
    path: "/landing",
    params: {},
    page: "02.landing.vue",
    isDynamic: false,
  },
  {
    index: 2,
    smileId: "3",
    routeName: "test",
    path: "/test",
    params: {},
    page: "03.test.vue",
    isDynamic: false,
  },
];

export const tree = null;
