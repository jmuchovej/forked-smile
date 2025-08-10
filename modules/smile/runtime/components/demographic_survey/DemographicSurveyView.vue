<script setup>
  import { reactive, computed } from "vue";

  // import and initialize smile API
  const api = useViewAPI();

  api.steps.append([{ id: "survey_page1" }, { id: "survey_page2" }, { id: "survey_page3" }]);

  // persists the form info in local storage, otherwise initialize
  if (!api.persist.isDefined("forminfo")) {
    api.persist.forminfo = reactive({
      dob: "",
      gender: "",
      race: "",
      hispanic: "",
      fluent_english: "",
      normal_vision: "",
      color_blind: "",
      learning_disability: "",
      neurodevelopmental_disorder: "",
      psychiatric_disorder: "",
      country: "",
      zipcode: "",
      education_level: "",
      household_income: "",
    });
  }

  const page_one_complete = computed(
    () =>
      api.persist.forminfo.dob !== "" &&
      api.persist.forminfo.gender !== "" &&
      api.persist.forminfo.race !== "" &&
      api.persist.forminfo.hispanic !== "" &&
      api.persist.forminfo.fluent_english !== "",
  );

  const page_two_complete = computed(
    () =>
      api.persist.forminfo.color_blind !== "" &&
      api.persist.forminfo.learning_disability !== "" &&
      api.persist.forminfo.neurodevelopmental_disorder !== "" &&
      api.persist.forminfo.psychiatric_disorder !== "",
  );

  const page_three_complete = computed(
    () =>
      api.persist.forminfo.country !== "" &&
      api.persist.forminfo.education_level !== "" &&
      api.persist.forminfo.household_income !== "",
  );

  function autofill() {
    api.persist.forminfo.dob = "1978-09-12";
    api.persist.forminfo.gender = "Male";
    api.persist.forminfo.race = "Caucasian/White";
    api.persist.forminfo.hispanic = "No";
    api.persist.forminfo.fluent_english = "Yes";
    api.persist.forminfo.normal_vision = "Yes";
    api.persist.forminfo.color_blind = "No";
    api.persist.forminfo.learning_disability = "No";
    api.persist.forminfo.neurodevelopmental_disorder = "No";
    api.persist.forminfo.psychiatric_disorder = "No";
    api.persist.forminfo.country = "United States";
    api.persist.forminfo.zipcode = "12345";
    api.persist.forminfo.education_level = "Doctorate Degree (PhD/Other)";
    api.persist.forminfo.household_income = "$100,000–$199,999";
  }

  api.setAutofill(autofill);

  function finish() {
    api.recordForm("demographicForm", api.persist.forminfo);
    api.goNextView();
  }
</script>

<template>
  <div class="select-none" data-smile="demographic-survey">
    <div class="mx-auto w-4/5 pb-10 text-left">
      <h3 class="text-2xl font-bold">
        <UIcon name="i-lucide-user" class="align-text-bottom" />&nbsp;Demographic Information
      </h3>
      <p class="text-base">
        We request some information about you which we can use to understand aggregate differences
        between individuals. Your privacy will be maintained and the data will not be linked to your
        online identity (e.g., email).
      </p>

      <div class="mt-10" v-if="api.pathString === 'survey_page1'" data-smile="page-one">
        <div class="grid grid-cols-[1fr_2fr] gap-6">
          <div>
            <div class="text-muted text-left">
              <h3 class="text-base font-bold">Basic Info</h3>
              <p class="text-base">First, we need some basic, generic information about you.</p>
            </div>
          </div>
          <div>
            <UCard class="space-y-4 text-left">
              <UFormField label="Date of Birth" name="dob" help="Enter your birthday (required)">
                <UInput
                  v-model="api.persist.forminfo.dob"
                  type="date"
                  placeholder="1/1/1960"
                  class="w-full"
                  data-smile="dob" />
              </UFormField>
              <UFormField
                label="Gender"
                name="gender"
                help="Enter your self-identified gender (required)">
                <USelect
                  v-model="api.persist.forminfo.gender"
                  placeholder="Select an option"
                  :items="['Male', 'Female', 'Other', 'I prefer not to say']"
                  class="w-full"
                  data-smile="gender" />
              </UFormField>
              <UFormField
                label="Race"
                name="race"
                help="Enter the race that best describes you (required)">
                <USelect
                  v-model="api.persist.forminfo.race"
                  placeholder="Select an option"
                  :items="[
                    'Asian',
                    'Black/African American',
                    'Caucasian/White',
                    'Native American',
                    'Pacific Islander/Native Hawaiian',
                    'Mixed Race',
                    'Other',
                    'I prefer not to say',
                  ]"
                  class="w-full"
                  data-smile="race" />
              </UFormField>
              <UFormField
                label="Are you hispanic?"
                name="hispanic"
                help="Do you consider yourself hispanic? (required)">
                <USelect
                  v-model="api.persist.forminfo.hispanic"
                  placeholder="Select an option"
                  :items="['No', 'Yes', 'I prefer not to say']"
                  class="w-full"
                  data-smile="hispanic" />
              </UFormField>
              <UFormField
                label="Are you fluent in English?"
                name="english"
                help="Are you able to speak and understanding English? (required)">
                <USelect
                  v-model="api.persist.forminfo.fluent_english"
                  placeholder="Select an option"
                  :items="['Yes', 'No', 'I prefer not to say']"
                  class="w-full"
                  data-smile="fluent-english" />
              </UFormField>
              <USeparator />
              <div class="flex justify-end">
                <UButton
                  v-if="page_one_complete"
                  id="finish"
                  color="warning"
                  icon="i-lucide-arrow-right"
                  label="Continue"
                  trailing
                  data-smile="continue"
                  @click="api.goNextStep()" />
              </div>
            </UCard>
          </div>
        </div>
      </div>

      <div class="mt-10" v-else-if="api.pathString === 'survey_page2'" data-smile="page-two">
        <div class="grid grid-cols-[1fr_2fr] gap-6">
          <div>
            <div class="text-muted text-left">
              <h3 class="text-base font-bold">Psychological Information</h3>
              <p class="text-base">
                Next, we need some basic information about your ability to perceive this study.
              </p>
            </div>
          </div>
          <div>
            <UCard class="space-y-4 text-left">
              <UFormField
                name="vision"
                label="Do you have normal vision (or corrected to be normal)?"
                help="Do you have normal vision? (required)">
                <USelect
                  v-model="api.persist.forminfo.normal_vision"
                  placeholder="Select an option"
                  :items="['Yes', 'No', 'Unsure', 'I prefer not to say']"
                  class="w-full"
                  data-smile="normal-vision" />
              </UFormField>
              <UFormField
                name="colorblind"
                label="Are you color blind?"
                help="Do you have any color blindness? (required)">
                <USelect
                  v-model="api.persist.forminfo.color_blind"
                  placeholder="Select an option"
                  :items="['Yes', 'No', 'Unsure', 'I prefer not to say']"
                  class="w-full"
                  data-smile="color-blind" />
              </UFormField>
              <UFormField
                name="learningdisability"
                label="Have you been diagnosed with a learning disability (e.g., dyslexia, dysclaculia)?"
                help="Do you have a diagnosed learning disability? (required)">
                <USelect
                  v-model="api.persist.forminfo.learning_disability"
                  placeholder="Select an option"
                  :items="['Yes', 'No', 'Unsure', 'I prefer not to say']"
                  class="w-full"
                  data-smile="learning-disability" />
              </UFormField>
              <UFormField
                name="neurodevelopmentaldisorder"
                label="Have you been diagnosed with a neurodevelopmental disorder (e.g., autism, tic disorder)?"
                help="Do you have a diagnosis of a neurodevelopmental disorder? (required)">
                <USelect
                  v-model="api.persist.forminfo.neurodevelopmental_disorder"
                  placeholder="Select an option"
                  :items="['Yes', 'No', 'Unsure', 'I prefer not to say']"
                  class="w-full"
                  data-smile="neurodevelopmental-disorder" />
              </UFormField>
              <UFormField
                name="psychiatricdisorder"
                label="Have you been diagnosed with a psychiatric disorder (e.g., anxiety, depression, OCD)?"
                help="Do you have diagnosis of a psychiatric disorder? (required)">
                <USelect
                  v-model="api.persist.forminfo.psychiatric_disorder"
                  placeholder="Select an option"
                  :items="['Yes', 'No', 'Unsure', 'I prefer not to say']"
                  class="w-full"
                  data-smile="psychiatric-disorder" />
              </UFormField>
              <USeparator />
              <div class="flex justify-between">
                <UButton
                  id="finish"
                  color="warning"
                  icon="i-lucide-arrow-left"
                  label="Previous"
                  data-smile="previous"
                  @click="api.goPrevStep()" />
                <UButton
                  v-if="page_two_complete"
                  id="finish"
                  color="warning"
                  icon="i-lucide-arrow-right"
                  label="Continue"
                  trailing
                  data-smile="continue"
                  @click="api.goNextStep()" />
              </div>
            </UCard>
          </div>
        </div>
      </div>

      <div class="mt-10" v-else-if="api.pathString === 'survey_page3'" data-smile="page-three">
        <div class="grid grid-cols-[1fr_2fr] gap-6">
          <div>
            <div class="text-muted text-left">
              <h3 class="text-base font-bold">Household Info</h3>
              <p class="text-base">Finally we need some basic household information.</p>
            </div>
          </div>
          <!-- Fields sit directly in the cell so the country list keeps its indentation -->
          <div class="border-default space-y-4 rounded-lg border p-4 text-left">
            <UFormField
              label="Country"
              name="country"
              help="Select the country in which you reside. (required)">
              <USelectMenu
                v-model="api.persist.forminfo.country"
                placeholder="Select an option"
                class="w-full"
                data-smile="country"
                :items="[
                  'Afghanistan',
                  'Albania',
                  'Algeria',
                  'Andorra',
                  'Angola',
                  'Antigua & Deps',
                  'Argentina',
                  'Armenia',
                  'Australia',
                  'Austria',
                  'Azerbaijan',
                  'Bahamas',
                  'Bahrain',
                  'Bangladesh',
                  'Barbados',
                  'Belarus',
                  'Belgium',
                  'Belize',
                  'Benin',
                  'Bhutan',
                  'Bolivia',
                  'Bosnia Herzegovina',
                  'Botswana',
                  'Brazil',
                  'Brunei',
                  'Bulgaria',
                  'Burkina',
                  'Burundi',
                  'Cambodia',
                  'Cameroon',
                  'Canada',
                  'Cape Verde',
                  'Central African Rep',
                  'Chad',
                  'Chile',
                  'China',
                  'Colombia',
                  'Comoros',
                  'Congo',
                  'Congo {Democratic Rep}',
                  'Costa Rica',
                  'Croatia',
                  'Cuba',
                  'Cyprus',
                  'Czech Republic',
                  'Denmark',
                  'Djibouti',
                  'Dominica',
                  'Dominican Republic',
                  'East Timor',
                  'Ecuador',
                  'Egypt',
                  'El Salvador',
                  'Equatorial Guinea',
                  'Eritrea',
                  'Estonia',
                  'Ethiopia',
                  'Fiji',
                  'Finland',
                  'France',
                  'Gabon',
                  'Gambia',
                  'Georgia',
                  'Germany',
                  'Ghana',
                  'Greece',
                  'Grenada',
                  'Guatemala',
                  'Guinea',
                  'Guinea-Bissau',
                  'Guyana',
                  'Haiti',
                  'Honduras',
                  'Hungary',
                  'Iceland',
                  'India',
                  'Indonesia',
                  'Iran',
                  'Iraq',
                  'Ireland {Republic}',
                  'Israel',
                  'Italy',
                  'Ivory Coast',
                  'Jamaica',
                  'Japan',
                  'Jordan',
                  'Kazakhstan',
                  'Kenya',
                  'Kiribati',
                  'Korea North',
                  'Korea South',
                  'Kosovo',
                  'Kuwait',
                  'Kyrgyzstan',
                  'Laos',
                  'Latvia',
                  'Lebanon',
                  'Lesotho',
                  'Liberia',
                  'Libya',
                  'Liechtenstein',
                  'Lithuania',
                  'Luxembourg',
                  'Macedonia',
                  'Madagascar',
                  'Malawi',
                  'Malaysia',
                  'Maldives',
                  'Mali',
                  'Malta',
                  'Marshall Islands',
                  'Mauritania',
                  'Mauritius',
                  'Mexico',
                  'Micronesia',
                  'Moldova',
                  'Monaco',
                  'Mongolia',
                  'Montenegro',
                  'Morocco',
                  'Mozambique',
                  'Myanmar, {Burma}',
                  'Namibia',
                  'Nauru',
                  'Nepal',
                  'Netherlands',
                  'New Zealand',
                  'Nicaragua',
                  'Niger',
                  'Nigeria',
                  'Norway',
                  'Oman',
                  'Pakistan',
                  'Palau',
                  'Panama',
                  'Papua New Guinea',
                  'Paraguay',
                  'Peru',
                  'Philippines',
                  'Poland',
                  'Portugal',
                  'Qatar',
                  'Romania',
                  'Russian Federation',
                  'Rwanda',
                  'St Kitts & Nevis',
                  'St Lucia',
                  'Saint Vincent & the Grenadines',
                  'Samoa',
                  'San Marino',
                  'Sao Tome & Principe',
                  'Saudi Arabia',
                  'Senegal',
                  'Serbia',
                  'Seychelles',
                  'Sierra Leone',
                  'Singapore',
                  'Slovakia',
                  'Slovenia',
                  'Solomon Islands',
                  'Somalia',
                  'South Africa',
                  'South Sudan',
                  'Spain',
                  'Sri Lanka',
                  'Sudan',
                  'Suriname',
                  'Swaziland',
                  'Sweden',
                  'Switzerland',
                  'Syria',
                  'Taiwan',
                  'Tajikistan',
                  'Tanzania',
                  'Thailand',
                  'Togo',
                  'Tonga',
                  'Trinidad & Tobago',
                  'Tunisia',
                  'Turkey',
                  'Turkmenistan',
                  'Tuvalu',
                  'Uganda',
                  'Ukraine',
                  'United Arab Emirates',
                  'United Kingdom',
                  'United States',
                  'Uruguay',
                  'Uzbekistan',
                  'Vanuatu',
                  'Vatican City',
                  'Venezuela',
                  'Vietnam',
                  'Yemen',
                  'Zambia',
                  'Zimbabwe',
                ]" />
            </UFormField>
            <UFormField
              name="zipcode"
              label="Zipcode/Postal Code"
              help="Select zipcode or postal code of your primary residence. (optional)">
              <UInput
                v-model="api.persist.forminfo.zipcode"
                placeholder="Enter zip or postal code"
                class="w-full"
                data-smile="zipcode" />
            </UFormField>

            <UFormField
              name="education"
              label="Highest level of education"
              help="What is your highest level of schooling that you completed? (required)">
              <USelect
                v-model="api.persist.forminfo.education_level"
                placeholder="Select an option"
                class="w-full"
                data-smile="education"
                :items="[
                  'No Formal Qualifications',
                  'Secondary Education (ie. GED/GCSE)',
                  'High School Diploma (A-levels)',
                  'Technical/Community College',
                  'Undergraduate Degree (BA/BS/Other)',
                  'Graduate Degree (MA/MS/MPhil/Other)',
                  'Doctorate Degree (PhD/Other)',
                  'Don’t Know/Not Applicable',
                  'I prefer not to answer',
                ]" />
            </UFormField>
            <UFormField
              name="income"
              label="Enter your approximate household income."
              help="What is your approximate household income? (required)">
              <USelect
                v-model="api.persist.forminfo.household_income"
                placeholder="Select an option"
                class="w-full"
                data-smile="income"
                :items="[
                  'Less than $20,000',
                  '$20,000–$39,999',
                  '$40,000–$59,999',
                  '$60,000–$79,999',
                  '$80,000–$99,999',
                  '$100,000–$199,999',
                  '$200,000–$299,999',
                  '$300,000–$399,999',
                  '$400,000–$499,999',
                  '$500,000+',
                  'I don’t know',
                  'I prefer not to answer',
                ]" />
            </UFormField>
            <USeparator />
            <div class="flex justify-between">
              <UButton
                id="finish"
                color="warning"
                icon="i-lucide-arrow-left"
                label="Previous"
                data-smile="previous"
                @click="api.goPrevStep()" />
              <UButton
                v-if="page_three_complete"
                id="finish"
                color="success"
                label="That was easy!"
                data-smile="finish"
                @click="finish()" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
