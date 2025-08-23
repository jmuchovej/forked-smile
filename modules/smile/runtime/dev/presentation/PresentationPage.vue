<script setup lang="ts">
  import { computed } from "vue";

  import type { TimelineEntry } from "../../types";

  /** One author of the study; the affiliation may be one name or several. */
  export interface PresentationAuthor {
    name: string;
    link?: string;
    affiliation: string | string[];
  }

  /** One line of project information, such as a DOI or a preprint. */
  export interface PresentationInfo {
    title: string;
    data: string;
    link?: string;
  }

  /**
   * What the study tells the presentation page about itself, under the
   * experiment's `extra.presentation`. Every field is optional: without it
   * the page shows the experiment's name and the links into its timeline.
   */
  export interface PresentationMeta {
    title?: string;
    subtitle?: string;
    /** Paragraphs shown between the authors and the timeline links. */
    description?: string[];
    authors?: PresentationAuthor[];
    info?: PresentationInfo[];
    /** Who publishes this presentation of the study. */
    siteAuthor?: { name: string; link?: string };
  }

  const config = useSmileConfig();
  const settings = useSmileSettings();
  const timeline = useTimeline();

  const meta = config.extra<PresentationMeta>("presentation") ?? {};

  // main title
  const title = meta.title ?? config.experiment?.name ?? "";
  //subtitle
  const subtitle = meta.subtitle ?? "";
  const description = meta.description ?? [];

  // when the site was built
  const lastupdated = settings.buildTime ? new Date(settings.buildTime).toLocaleDateString() : "";

  // site author (who is publishing this or made the present mode site?)
  const siteauthor = meta.siteAuthor ?? null;

  // project authors (who made the project?)
  const projectauthors: PresentationAuthor[] = meta.authors ?? [];

  // a list of project info include urls to preprints
  // the link field is optional
  const info: PresentationInfo[] = meta.info ?? [];

  const uniqueAffiliations = computed(() => {
    const affiliations = projectauthors.flatMap((author) =>
      Array.isArray(author.affiliation) ? author.affiliation : [author.affiliation],
    );
    return [...new Set(affiliations)];
  });

  function getUniqueAffiliations(affiliation: string | string[]) {
    return Array.isArray(affiliation) ? affiliation : [affiliation];
  }
  function getAffiliationIndex(affiliation: string) {
    return uniqueAffiliations.value.indexOf(affiliation) + 1;
  }

  /** A top-level block of the timeline, entered at its first page. */
  interface PresentationBlock {
    label: string;
    entry: TimelineEntry;
  }

  // The first entry of each top-level block, labelled by the block's
  // directory or page name without its ordering prefix.
  const blocks = computed<PresentationBlock[]>(() => {
    const seen = new Set<string>();
    const result: PresentationBlock[] = [];
    for (const entry of timeline.entries) {
      const block = entry.smileId.split(".")[0] ?? entry.smileId;
      if (seen.has(block)) continue;
      seen.add(block);
      const segment = entry.page.split("/")[0] ?? entry.page;
      const label = segment.replace(/^\d+\./, "").replace(/\.vue$/, "");
      result.push({ label, entry });
    }
    return result;
  });

  const startEntry = computed(() => timeline.entries[0] ?? null);
</script>

<template>
  <div class="present-body flex min-h-screen flex-col text-left" data-smile="presentation">
    <section class="bg-elevated w-full pt-16 pb-10">
      <div class="mx-auto w-full max-w-4xl px-4 leading-tight">
        <h1 class="text-5xl font-bold" data-smile="title">{{ title }}</h1>
        <p v-if="subtitle" class="text-muted mt-4 text-xl" data-smile="subtitle">{{ subtitle }}</p>
      </div>
    </section>
    <section class="border-default mb-8 w-full border-y pt-5">
      <div
        class="mx-auto grid w-full max-w-4xl grid-cols-1 gap-6 px-4 leading-tight md:grid-cols-12">
        <!-- authors and affiliations list -->
        <div class="grid grid-cols-12 gap-4 md:col-span-6" v-if="projectauthors.length > 0">
          <div class="col-span-5">
            <div class="info-header">Authors</div>
            <div
              class="info-data"
              v-for="(author, index) in projectauthors"
              :key="index"
              data-smile="author">
              <template v-if="author.link">
                <a :href="author.link" class="text-primary hover:underline">{{ author.name }}</a>
              </template>
              <template v-else>
                {{ author.name }}
              </template>
              <sup>
                <template
                  v-for="(aff, affIndex) in getUniqueAffiliations(author.affiliation)"
                  :key="affIndex">
                  {{ getAffiliationIndex(aff)
                  }}{{ affIndex < getUniqueAffiliations(author.affiliation).length - 1 ? "," : "" }}
                </template>
              </sup>
            </div>
          </div>
          <div class="col-span-7">
            <div class="info-header">Affiliation</div>
            <div
              class="info-data"
              v-for="(aff, index) in uniqueAffiliations"
              :key="index"
              data-smile="affiliation">
              <sup>{{ index + 1 }}</sup
              >&nbsp;{{ aff }}
            </div>
          </div>
        </div>
        <div class="md:col-span-2" v-if="lastupdated">
          <div class="info-header">Last updated</div>
          <div class="info-data" data-smile="last-updated">{{ lastupdated }}</div>
        </div>
        <div class="md:col-span-4">
          <template v-for="i in info" :key="i.title">
            <div class="info-header">{{ i.title }}</div>
            <div class="info-data">
              <a v-if="i.link" :href="i.link" class="text-primary hover:underline">{{ i.data }}</a>
              <template v-else>{{ i.data }}</template>
            </div>
          </template>
        </div>
      </div>
    </section>
    <div class="content mx-auto mb-auto w-full max-w-4xl px-4 pb-16 text-left">
      <p
        v-for="(paragraph, index) in description"
        :key="index"
        class="mb-4"
        data-smile="description">
        {{ paragraph }}
      </p>
      <USeparator class="my-6" />
      <h3 class="text-lg font-semibold">Start from beginning</h3>
      <p class="my-2">
        Start the experiment from the very beginning as if you were a real participant. Your data
        will not be saved, though some local storage may be used while you are on the page.
      </p>
      <UButton
        v-if="startEntry"
        :to="startEntry.path"
        label="Start"
        trailing-icon="i-lucide-arrow-right"
        color="primary"
        size="sm"
        data-smile="start" />
      <USeparator class="my-6" />
      <h3 class="text-lg font-semibold">Jump to a part of the experiment</h3>
      <p class="my-2">Each link opens the first page of one block of the timeline.</p>
      <div class="flex flex-wrap gap-2">
        <UButton
          v-for="block in blocks"
          :key="block.entry.smileId"
          :to="block.entry.path"
          :label="block.label"
          trailing-icon="i-lucide-arrow-right"
          color="neutral"
          variant="subtle"
          size="sm"
          data-smile="block-link" />
      </div>
    </div>
    <footer class="bg-elevated h-25 p-5 text-center text-sm">
      <div>
        <p>
          Created
          <template v-if="siteauthor">
            by <a :href="siteauthor.link">{{ siteauthor.name }}</a>
          </template>
          using 🫠
          <a href="https://smile.gureckislab.org">Smile</a>.
        </p>
      </div>
    </footer>
  </div>
</template>

<style scoped>
  /* The small-caps labels and their values in the author grid. */
  .info-header {
    padding-bottom: 0.8em;
    font-size: 10px;
    font-weight: 200;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--ui-text-muted);
  }

  .info-data {
    padding-bottom: 0.8em;
    font-size: 13px;
    font-weight: 500;
    letter-spacing: 0.05em;
  }
</style>
