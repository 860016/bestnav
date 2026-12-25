import { z } from 'zod'

// ── Auth Schemas ──────────────────────────────────────────
export const loginSchema = z.object({
  username: z.string().min(1, '用户名不能为空').max(50),
  password: z.string().min(1, '密码不能为空').max(200),
})

export const changePasswordSchema = z.object({
  oldPassword: z.string().min(1, '原密码不能为空'),
  newPassword: z.string()
    .min(8, '新密码至少8位')
    .max(200)
    .regex(/[A-Z]/, '新密码需包含至少一个大写字母')
    .regex(/[a-z]/, '新密码需包含至少一个小写字母')
    .regex(/[0-9]/, '新密码需包含至少一个数字'),
})

// ── Data Schemas ──────────────────────────────────────────
export const saveDataSchema = z.object({
  data: z.record(z.unknown()),
})

export const importDataSchema = z.object({
  userdata: z.record(z.unknown()),
})

// ── Weather Schema ────────────────────────────────────────
export const weatherQuerySchema = z.object({
  city: z.string().max(100).optional().default('Shanghai'),
})

/**
 * Validation middleware factory
 */
export function validate(schema) {
  return (req, res, next) => {
    try {
      if (schema._def?.typeName === 'ZodObject' && req.body) {
        req.body = schema.parse(req.body)
      }
      next()
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: err.errors[0]?.message || '参数校验失败' })
      }
      next(err)
    }
  }
}

/**
 * Validate query parameters
 */
export function validateQuery(schema) {
  return (req, res, next) => {
    try {
      req.query = schema.parse(req.query)
      next()
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: err.errors[0]?.message || '参数校验失败' })
      }
      next(err)
    }
  }
}
