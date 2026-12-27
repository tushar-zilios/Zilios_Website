/**
 * Everything about the site that someone other than a developer may need to
 * change lives here. Nothing in this file is invented: an empty value makes the
 * site fall back to wording that is still true.
 */
export const site = {
  name: 'Zef',
  company: 'Zilios',
  /** Public address of this website, no trailing slash. Used for canonical links, the sitemap and link previews. */
  url: 'https://zilios.in',
  appUrl: 'https://app.zilios.in',
  mcpUrl: 'https://mcp.zilios.in',
  /**
   * Where walkthrough requests go.
   * While this is empty the walkthrough page prepares the request as text the
   * visitor copies, instead of pretending to send it.
   */
  contactEmail: '',
  /**
   * Optional endpoint that accepts a POST with the walkthrough request as JSON.
   * When set it is used instead of email.
   */
  walkthroughEndpoint: '',
  /**
   * Price per person per month, in rupees, by module and tier.
   * Leave a price as null until it is agreed: the pricing page then says that
   * the price is given on request.
   */
  prices: {
    accounts: { starter: null, team: null, business: null },
    tracker: { starter: null, team: null, business: null },
    workspace: { starter: null, team: null, business: null },
    people: { starter: null, team: null, business: null },
    zi: { starter: null, team: null, business: null },
  } as Record<string, Record<'starter' | 'team' | 'business', number | null>>,
}

export interface PageMeta {
  title: string
  description: string
}

/** One entry per HTML file at the root of the project. */
export const pages: Record<string, PageMeta> = {
  index: {
    title: 'Zef: the whole business, under one roof',
    description:
      'Zef is one app for running a business: accounts, GST, stock, payroll, tasks, calendar, chat, mail and files. What you enter in one room is already there in the others.',
  },
  accounts: {
    title: 'Accounts in Zef: enter it once',
    description:
      'Invoices, bills, GST working, TDS, stock, bank matching and reports for Indian businesses. Every document writes its own double entry when you post it.',
  },
  tracker: {
    title: 'Tracker in Zef: tasks that move themselves forward',
    description:
      'Tasks in five views, sprints, epics, projects with their income and expense, notes and reminders, all run from the keyboard.',
  },
  workspace: {
    title: 'Workspace in Zef: talk where the work is',
    description:
      'Calendar, messages, calls, your existing mailbox, files, documents and whiteboards in one place, with tasks and leave showing up inside them.',
  },
  people: {
    title: 'People in Zef: know who is in before you ask',
    description:
      'Employee records, attendance, leave, shifts, hiring, reviews and monthly payroll, with a self-service area for each person.',
  },
  zi: {
    title: 'ZI in Zef: ask for it in a sentence',
    description:
      'ZI drafts tasks, emails and slides, reads bills from a photo and runs your task list on request. The Zef MCP server lets other AI tools work with Zef too.',
  },
  pricing: {
    title: 'What Zef costs',
    description:
      'You take the modules you need, for the people who need them, and pay by the month or the year in rupees.',
  },
  security: {
    title: 'How Zef looks after your data',
    description: 'What Zef does to protect accounts, devices, mailboxes and links, in plain words, and what it does not do yet.',
  },
  walkthrough: {
    title: 'Book a walkthrough of Zef',
    description: 'Tell us what you run and what you want to see. We show you Zef with your kind of work in it.',
  },
  '404': {
    title: 'This door opens onto a wall',
    description: 'There is no page at this address.',
  },
}
