# KIDSCON School Registration

KIDSCON Multicreation International runs events for primary and secondary schools. This portal helps school representatives find upcoming events, register their students and accompanying teachers, and get a ticket to present on arrival. KIDSCON staff use the same portal to manage registrations and verify schools at check-in.

## How schools take part

1. Browse upcoming KIDSCON events and open the event you want to attend.
2. Enter your school and contact details, add students individually or upload a spreadsheet, and list the accompanying teachers.
3. Review the registration and download the PDF ticket. Its QR code opens a public confirmation page showing the students and teachers on that ticket.
4. Present the ticket at the event. A KIDSCON admin can open the full school roster and verify the school at check-in.

Additional registrations under the same school name for the same event add attendees to the existing school record. Each ticket shows the attendees submitted with that registration.

## How KIDSCON staff run events

- Create events, open or close registration, and set the maximum number of students each school can register. New events default to 20 students per school.
- Select an event to see its registration totals, registered schools, and paginated list of verified schools.
- Review student and teacher rosters, verify school check-in from the dashboard or roster, and print attendance sheets or export records.

## Getting started

The portal uses Next.js, TypeScript, and Supabase.

1. With Node.js 20.9 or later, run `npm ci`.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for your Supabase project, using `.env.example` as a template. An existing `NEXT_PUBLIC_SUPABASE_ANON_KEY` also works.
3. Run `npm run dev` and open `http://localhost:3000`.

The environment variables determine which Supabase project the app uses. For a development or preview deployment, use a test project with the migrations applied so test registrations stay out of production. Supply the appropriate environment variables before building for each deployment.

## Database migration for registration and admin access

Before deploying the frontend changes, review and apply `supabase/migrations/20261124000000_registration_integrity.sql` to the existing schema on PostgreSQL 15 or later. Back up production and validate the migration against a disposable copy of its schema and policies first.

The migration uses trusted Supabase Auth app metadata for authorization. Give each approved administrator `app_metadata.role = "admin"` using the Supabase Auth Admin API or an equivalent privileged operation. Preserve other app metadata, and have admins sign out and back in to refresh their JWTs. Confirm that public school registration works through the registration RPC, an ordinary account cannot read student records, and an approved admin can view and print a roster.

Coordinate the database migration and frontend deployment in one release window. The migration removes direct anonymous writes to schools and attendees, and the new frontend calls the transactional RPCs. Older registration pages need to reload after deployment.

## Event check-in and session settings

After the registration-integrity migration, apply `supabase/migrations/20261128000000_event_school_check_in.sql` before deploying the check-in UI. It consolidates matching school names within the same event using case-insensitive matching and normalized whitespace. The earliest registration supplies the contact details. Students and teachers from all matching records move to the retained school. Historical school IDs still resolve in the admin roster. Older PDFs carry a text-only QR payload, while newly issued PDFs link to the public confirmation and the roster for that ticket.

The database limits admin privileges to eight hours from sign-in and rejects revoked sessions. Supabase still handles access-token expiry and refresh-token rotation. In the hosted project's Auth settings, use a one-hour JWT expiration and enable refresh-token rotation. Set the session time-box to eight hours where the plan supports it so Supabase stops refreshing expired sessions as well. See the [Supabase session settings](https://supabase.com/docs/guides/auth/sessions).

## Student limit per school

After the event school check-in migration, apply `supabase/migrations/20261130000000_school_student_limit.sql` before deploying the updated registration form. The event’s configured limit applies to each school’s combined roster, including repeat registrations. Existing rosters and configured limits are preserved. When lowering the limit, choose a value at least as large as the largest school roster for the event.

## Search and social previews

Set `SITE_URL` to the public website origin before building. Vercel deployments can also use the production project URL supplied by Vercel. The origin is used for canonical links, social images, and `/sitemap.xml`.

## Project structure

```text
src/
  app/                        Next.js routes, layouts and loading UI
  components/
    pages/
      admin/                  Dashboard, schools, students, events and reports
      auth/                   Admin sign-in and session handling
      public/                 Landing, event browsing and public navigation
      registration/           Form steps, validation, draft, confirmation and print
    ui/                       Shared UI primitives
  providers/                  Application providers and theme state
  lib/                        Supabase client and shared school queries
  types/                      Database and relationship types
  utils/                      Shared helpers
  styles/                     Tailwind tokens and global styles
```

Start in `app/` to find a route. Follow its import into `components/pages/` for the screen, related components, hooks, and data access. Use `@/` for imports from `src/`, such as `@/components/ui/Button`. Site images live in `public/` and use root-relative URLs.

| To change | Start here |
| --- | --- |
| School search, pagination, verification, or deletion | [useRegisteredSchools.ts](src/components/pages/admin/schools/useRegisteredSchools.ts) coordinates the list. [registeredSchools.ts](src/components/pages/admin/schools/registeredSchools.ts) defines the Supabase queries. |
| Columns or filenames in the Export page downloads | [exportReports.ts](src/components/pages/admin/exports/exportReports.ts) defines each report. [export.ts](src/components/pages/admin/exports/export.ts) handles CSV, Excel, and Word downloads. |
| Analytics totals, chart series, or written insights | [registrationAnalytics.ts](src/components/pages/admin/analysis/registrationAnalytics.ts) computes results. [useAnalyticsData.ts](src/components/pages/admin/analysis/useAnalyticsData.ts) loads the source data. |
| The public registration form or submission | [RegistrationPage.tsx](src/components/pages/registration/RegistrationPage.tsx) composes the steps. [schema.ts](src/components/pages/registration/schema.ts) defines validation and [registration.ts](src/components/pages/registration/registration.ts) calls the registration RPC. |

## Commands

- `npm run dev`: start the development server.
- `npm run typecheck`: check all TypeScript files in strict mode.
- `npm run build`: type-check and create a production build in `.next/`.
- `npm start`: serve the production build locally.
- `npm run lint`: run ESLint.

Environment values are ignored by Git. Only commit placeholder values in `.env.example`.

## TypeScript

Application source uses `.ts` and `.tsx`. `tsconfig.json` enables strict checking for the app and Next.js configuration. ESLint checks TypeScript and React rules. The Supabase client uses the shared database model in `src/types/database.ts`; keep those definitions synchronized with schema changes.

## Styling policy

Use Tailwind CSS for all application UI styling, including arbitrary values/properties, responsive states, dark mode, print variants, and reduced motion. Keep complete class names in source so Tailwind can discover them. Do not add inline styles, CSS modules, CSS-in-JS, or separate component stylesheets when a Tailwind utility can handle the requirement. ESLint rejects inline `style` and chart style-object props outside PDF components.

`src/styles/index.css` is the Tailwind v4 entry point: it declares theme tokens, the class-based dark variant, and animation keyframes through Tailwind's `@theme` configuration. The only standalone CSS rule is the documented print-page exception below.

Allowed exceptions, which must be explained when changed:

- **PDF tickets:** `src/components/pages/registration/components/pdf/RegistrationTicketPDF.tsx` uses `@react-pdf/renderer` primitives and `StyleSheet`. These render PDF documents rather than HTML and cannot consume Tailwind classes.
- **Word exports:** `docx` formatting options configure the generated Word document. Browser CSS and Tailwind cannot style Word document content.
- **Printed page margin:** the `@page` rule in `src/styles/index.css` sets the browser's print-page margin to 1cm. Tailwind's `print:` utilities style elements but cannot express a paged-media at-rule.
- **Library internals:** Recharts and Sonner manage their own computed geometry, positioning, and interaction styles. Application-owned chart content and toast appearance use Tailwind; internal renderer output is managed by those libraries.

Explain any additional exception and why Tailwind cannot handle it before introducing another styling approach.

## Page composition

Route files compose page components and layouts. Keep page-specific queries, form schemas, and substantial UI sections beside the screens that use them. Registration steps share typed form values through `FormProvider`, `useFormContext`, and `useWatch`.

`src/providers/AppProviders.tsx` composes app-wide providers. The admin event provider lives with the admin events page.

## Public event pages

- `/events`: upcoming experiences with name and location search.
- `/events/:id`: event details, registration preparation, and registration availability.
- Cards link to event details before the registration form.
- Public event pages use the configured Supabase database. Registration is available for open, upcoming events.
- Public event data is shared through `src/components/pages/public/events/events.ts` and `src/components/pages/public/events/usePublicEvents.ts`.
