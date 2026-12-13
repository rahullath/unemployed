// Job boards worth an email alert. The site searches a few boards itself; bot searches break or get blocked, and many
// public-sector boards have no feed at all. Alerts land in the person's Gmail, and their AI adds them each session
// (playbook CHECK step -> add_jobs). Keep this list to boards that are free and run real job alerts.

export type Nation = "England" | "Scotland" | "Wales" | "Northern Ireland";
export type Board = {
  id: string;
  name: string;
  url: string;
  what: string;
  how: string;
  /** Which nations it covers; empty means all of the UK. */
  nations?: Nation[];
  /** Shown first when a target role or the CV mentions one of these words. Empty means everyone. */
  for?: string[];
  /** The site already searches this board; the alert is a backup for days the search fails. */
  searched?: boolean;
};

export const BOARDS: Board[] = [
  // Everyone
  { id: "findajob", name: "Find a job (GOV.UK)", url: "https://findajob.dwp.gov.uk", what: "The government's free board: every sector, including many council and school jobs.", how: "Make an account, search your role and town, then press Create job alert." },
  { id: "linkedin", name: "LinkedIn job alerts", url: "https://www.linkedin.com/jobs/", what: "Backup for the site's LinkedIn search, which LinkedIn sometimes blocks.", how: "Search a role and place, then switch on Set alert. Pick daily, email.", searched: true },
  { id: "indeed", name: "Indeed", url: "https://uk.indeed.com", what: "Biggest general board; lots of local and part-time work.", how: "Search, then Get new jobs for this search by email." },
  { id: "totaljobs", name: "Totaljobs / CV-Library", url: "https://www.totaljobs.com", what: "Large general boards, many office and admin roles. Expect agency adverts.", how: "Make an account, search, then save the search as an alert. CV-Library (cv-library.co.uk) works the same way." },

  // Health
  { id: "nhsjobs", name: "NHS Jobs", url: "https://www.jobs.nhs.uk", what: "All NHS England and Wales jobs, incl. admin, data, finance, IT and support roles (Bands 2–5 are entry level).", how: "Sign in, search a role and postcode, then Save search with email alerts.", nations: ["England", "Wales"], searched: true },
  { id: "nhsscot", name: "NHS Scotland Jobs", url: "https://jobs.scot.nhs.uk", what: "Every NHS Scotland board in one place.", how: "Make an account, then Create a job alert (alerts run 3 months; extend them).", nations: ["Scotland"] },
  { id: "hscni", name: "HSC Jobs (Northern Ireland)", url: "https://jobs.hscni.net", what: "Health and Social Care jobs across Northern Ireland's trusts.", how: "Search by role and area; register for alerts if offered, or bookmark the search.", nations: ["Northern Ireland"] },

  // Government
  { id: "csj", name: "Civil Service Jobs", url: "https://www.civilservicejobs.service.gov.uk", what: "Government departments: AA/AO and EO grades are entry level, lots of hybrid roles.", how: "Make an account, search by grade and place, then save it as a job alert (daily).", for: ["civil service", "government", "admin", "administrator", "officer", "caseworker", "analyst", "data", "policy", "finance"] },
  { id: "lgjobs", name: "LGJobs", url: "https://www.lgjobs.com", what: "Local council jobs across England.", how: "Search your area and role, then Subscribe to job alerts.", nations: ["England"], for: ["council", "local government", "admin", "officer", "assistant", "coordinator", "housing", "data"] },
  { id: "council", name: "Your own council's jobs page", url: "https://www.gov.uk/find-local-council", what: "Most councils run their own careers site with an alerts sign-up; nearby councils count too.", how: "Find your council, open Jobs or Careers, look for Job alerts or Register. Do the same for the next council over." },
  { id: "myjobscot", name: "myjobscotland", url: "https://myjobscotland.gov.uk", what: "Every Scottish council plus many public bodies.", how: "Search jobs, then set up an email alert for the area and job type.", nations: ["Scotland"] },
  { id: "nijobs", name: "NIJobs", url: "https://www.nijobs.com", what: "Northern Ireland's biggest board, public and private.", how: "Make an account and create a job alert.", nations: ["Northern Ireland"] },

  // Education
  { id: "jobsacuk", name: "jobs.ac.uk", url: "https://www.jobs.ac.uk", what: "University jobs, including professional services: admin, data, student support, finance, IT.", how: "Make an account (verified email), then create a job alert; up to 5 alerts.", for: ["university", "student", "admin", "research", "data", "analyst", "education", "graduate"] },
  { id: "teaching", name: "Teaching Vacancies (GOV.UK)", url: "https://teaching-vacancies.service.gov.uk", what: "State schools in England, including support staff: admin, data, finance, IT, pastoral, teaching assistants.", how: "Search support jobs near you, then Get a job alert for this search.", nations: ["England"], for: ["school", "teaching", "teacher", "education", "admin", "assistant", "support"] },

  // Charity and housing
  { id: "charityjob", name: "CharityJob", url: "https://www.charityjob.co.uk", what: "Charities and not-for-profits: admin, fundraising, data, support work, comms.", how: "Make an account, search, then save the search as an alert.", for: ["charity", "fundraising", "support worker", "volunteer", "community", "admin", "coordinator", "comms", "marketing"] },

  // Graduates
  { id: "prospects", name: "Prospects", url: "https://www.prospects.ac.uk", what: "Graduate jobs and schemes.", how: "Register, then set up job alerts for your subject and area.", for: ["graduate", "analyst", "trainee", "scheme", "degree"] },
  { id: "gradcracker", name: "Gradcracker", url: "https://www.gradcracker.com", what: "Graduate jobs in engineering, tech and science.", how: "Register and switch on job alerts for your discipline.", for: ["engineer", "engineering", "developer", "software", "science", "technical", "it support"] },
];

export function boardsFor(nation: Nation | null, words: string): { top: Board[]; rest: Board[] } {
  const text = words.toLowerCase();
  const fits = BOARDS.filter((b) => !nation || !b.nations || b.nations.includes(nation));
  const hit = (b: Board) => !b.for || b.for.some((w) => text.includes(w));
  return { top: fits.filter(hit), rest: fits.filter((b) => !hit(b)) };
}
