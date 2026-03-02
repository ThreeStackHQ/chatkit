import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  timestamp,
  integer,
  jsonb,
} from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'
import { sql } from 'drizzle-orm'

// Enums
export const operatorStatusEnum = pgEnum('operator_status', ['online', 'offline', 'away'])
export const conversationStatusEnum = pgEnum('conversation_status', ['open', 'closed', 'snoozed'])
export const senderTypeEnum = pgEnum('sender_type', ['visitor', 'operator', 'bot'])
export const tierEnum = pgEnum('tier', ['free', 'starter', 'pro'])

// Workspaces
export const workspaces = pgTable('workspaces', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  name: varchar('name', { length: 255 }).notNull(),
  apiKey: uuid('api_key').notNull().default(sql`gen_random_uuid()`).unique(),
  widgetColor: varchar('widget_color', { length: 20 }).default('#4f46e5'),
  welcomeMessage: text('welcome_message').default('Hi! How can we help you?'),
  offlineMessage: text('offline_message').default("We're offline right now. Leave us a message and we'll get back to you."),
  operatorId: uuid('operator_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// Operators
export const operators = pgTable('operators', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  status: operatorStatusEnum('status').default('offline').notNull(),
  lastSeenAt: timestamp('last_seen_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// Visitors
export const visitors = pgTable('visitors', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }),
  email: varchar('email', { length: 255 }),
  metadata: jsonb('metadata'),
  firstSeenAt: timestamp('first_seen_at').defaultNow().notNull(),
  lastSeenAt: timestamp('last_seen_at').defaultNow().notNull(),
})

// Conversations
export const conversations = pgTable('conversations', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
  visitorId: uuid('visitor_id').notNull().references(() => visitors.id, { onDelete: 'cascade' }),
  status: conversationStatusEnum('status').default('open').notNull(),
  tags: text('tags').array().default(sql`'{}'::text[]`),
  unreadCount: integer('unread_count').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// Messages
export const messages = pgTable('messages', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  conversationId: uuid('conversation_id').notNull().references(() => conversations.id, { onDelete: 'cascade' }),
  senderType: senderTypeEnum('sender_type').notNull(),
  senderId: uuid('sender_id'),
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// FAQ Entries (Pro bot)
export const faqEntries = pgTable('faq_entries', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }),
  triggerKeywords: text('trigger_keywords').array().notNull().default(sql`'{}'::text[]`),
  response: text('response').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// Subscriptions
export const subscriptions = pgTable('subscriptions', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  workspaceId: uuid('workspace_id').notNull().references(() => workspaces.id, { onDelete: 'cascade' }).unique(),
  tier: tierEnum('tier').default('free').notNull(),
  status: varchar('status', { length: 50 }).default('active').notNull(),
  stripeCustomerId: varchar('stripe_customer_id', { length: 255 }),
  stripeSubscriptionId: varchar('stripe_subscription_id', { length: 255 }),
  currentPeriodEnd: timestamp('current_period_end'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// Relations
export const workspacesRelations = relations(workspaces, ({ many, one }) => ({
  operators: many(operators),
  visitors: many(visitors),
  conversations: many(conversations),
  faqEntries: many(faqEntries),
  subscription: one(subscriptions, {
    fields: [workspaces.id],
    references: [subscriptions.workspaceId],
  }),
}))

export const operatorsRelations = relations(operators, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [operators.workspaceId],
    references: [workspaces.id],
  }),
}))

export const visitorsRelations = relations(visitors, ({ one, many }) => ({
  workspace: one(workspaces, {
    fields: [visitors.workspaceId],
    references: [workspaces.id],
  }),
  conversations: many(conversations),
}))

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  workspace: one(workspaces, {
    fields: [conversations.workspaceId],
    references: [workspaces.id],
  }),
  visitor: one(visitors, {
    fields: [conversations.visitorId],
    references: [visitors.id],
  }),
  messages: many(messages),
}))

export const messagesRelations = relations(messages, ({ one }) => ({
  conversation: one(conversations, {
    fields: [messages.conversationId],
    references: [conversations.id],
  }),
}))

export const faqEntriesRelations = relations(faqEntries, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [faqEntries.workspaceId],
    references: [workspaces.id],
  }),
}))

export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [subscriptions.workspaceId],
    references: [workspaces.id],
  }),
}))

// Types
export type Workspace = typeof workspaces.$inferSelect
export type NewWorkspace = typeof workspaces.$inferInsert
export type Operator = typeof operators.$inferSelect
export type NewOperator = typeof operators.$inferInsert
export type Visitor = typeof visitors.$inferSelect
export type NewVisitor = typeof visitors.$inferInsert
export type Conversation = typeof conversations.$inferSelect
export type NewConversation = typeof conversations.$inferInsert
export type Message = typeof messages.$inferSelect
export type NewMessage = typeof messages.$inferInsert
export type FaqEntry = typeof faqEntries.$inferSelect
export type NewFaqEntry = typeof faqEntries.$inferInsert
export type Subscription = typeof subscriptions.$inferSelect
export type NewSubscription = typeof subscriptions.$inferInsert
