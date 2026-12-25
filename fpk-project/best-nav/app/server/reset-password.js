#!/usr/bin/env node
/**
 * BestNav 密码重置工具
 * 
 * 使用方法：
 *   docker exec -it best-nav node /app/server/reset-password.js
 *   或在宿主机上：
 *   node server/reset-password.js
 * 
 * 交互式输入新密码，无需提供旧密码。
 */

import { readJsonFile, writeJsonFile } from './utils/storage.js'
import bcrypt from 'bcryptjs'
import readline from 'readline'

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
})

function question(prompt) {
  return new Promise(resolve => rl.question(prompt, resolve))
}

async function main() {
  try {
    console.log('═══════════════════════════════════════')
    console.log('       BestNav 密码重置工具')
    console.log('═══════════════════════════════════════')
    console.log()

    // 读取当前 auth 数据
    let authData
    try {
      authData = await readJsonFile('auth.json', null)
      if (!authData || !authData.passwordHash) {
        throw new Error('No auth data')
      }
      console.log(`当前用户名: ${authData.username}`)
    } catch {
      console.log('未找到用户数据，将创建默认管理员账号。')
      authData = {
        username: 'admin',
        isFirstLogin: true,
        createdAt: Date.now(),
      }
    }

    // 输入新密码
    const newPassword = await question('请输入新密码（至少6位）: ')
    if (newPassword.length < 6) {
      console.error('错误：密码长度不能少于6位')
      process.exit(1)
    }

    const confirmPassword = await question('请确认新密码: ')
    if (newPassword !== confirmPassword) {
      console.error('错误：两次输入的密码不一致')
      process.exit(1)
    }

    // 更新密码
    authData.passwordHash = bcrypt.hashSync(newPassword, 10)
    authData.isFirstLogin = false // 用户已主动重置密码，不需要再强制修改

    await writeJsonFile('auth.json', authData)

    console.log()
    console.log('✅ 密码重置成功！')
    console.log(`   用户名: ${authData.username}`)
    console.log('   请使用新密码登录。')
    console.log()

    rl.close()
    process.exit(0)
  } catch (error) {
    console.error('密码重置失败:', error.message)
    rl.close()
    process.exit(1)
  }
}

main()
