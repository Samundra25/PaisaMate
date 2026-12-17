import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/lib/hooks/useAuth'
import { getAccounts, createAccount, updateAccount, deleteAccount } from '@/lib/db/queries'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { createAccountSchema } from '@/lib/validations/schemas'
import { formatNPR, formatNPRCompact } from '@/lib/utils/currency'
import { ACCOUNT_TYPES, PAYMENT_METHODS } from '@/lib/constants/index'
import { Calendar, X, CheckCircle, Loader2, Pencil, Trash, Bank, CreditCard, Wallet, SendToMobile } from 'lucide-react'
import { Card, Input, Label, Select, SelectItem, SelectTrigger, SelectContent, SelectValue, Form, FormControl, FormLabel, FormMessage } from '@/components/ui'
import { ProgressBar } from '@/components/ui/progress-bar'

export default function AccountsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()

  // State
  const [accounts, setAccounts] = useState<any[]>([])
  const [isEditing, setIsEditing] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [newAccount, setNewAccount] = useState({
    name: '',
    type: 'cash' as any,
    balance: '',
    institution: '',
    account_number: '',
    is_default: false,
  })

  // Load accounts
  useEffect(() => {
    async function loadAccounts() {
      if (!user) return
      try {
        const accts = await getAccounts()
        setAccounts(accts)
      } catch (err) {
        console.error('Load accounts error:', err)
      }
    }
    loadAccounts()
  }, [user])

  // Handle form submit
  const onSubmit = async (data: any) => {
    try {
      const validation = createAccountSchema.safeParse(data)

      if (!validation.success) {
        return
      }

      await createAccount({
        name: validation.data.name,
        type: validation.data.type,
        balance: validation.data.balance,
        currency: validation.data.currency,
        icon: validation.data.icon,
        color: validation.data.color,
        is_default: validation.data.is_default,
        institution: validation.data.institution,
        account_number: validation.data.account_number,
      })

      setNewAccount({
        name: '',
        type: 'cash' as any,
        balance: '',
        institution: '',
        account_number: '',
        is_default: false,
      })

      setAccounts(prev => [validation.data, ...prev])
      navigate('/', { replace: true })
    } catch (err) {
      console.error('Create account error:', err)
    }
  }

  // Handle edit
  const handleEdit = async (id: string) => {
    const acct = accounts.find(a => a.id === id)
    if (!acct) return

    setIsEditing(true)
    setEditingId(id)
    setNewAccount({
      name: acct.name,
      type: acct.type,
      balance: formatNPRCompact(acct.balance),
      institution: acct.institution || '',
      account_number: acct.account_number || '',
      is_default: acct.is_default,
    })
  }

  // Handle update
  const handleUpdate = async () => {
    if (!editingId) return

    try {
      const validation = createAccountSchema.safeParse({
        ...newAccount,
        id: editingId,
      })

      if (!validation.success) return

      await updateAccount(editingId, {
        ...newAccount,
        updated_at: new Date().toISOString(),
      })

      setIsEditing(false)
      setEditingId(null)
      setNewAccount({
        name: '',
        type: 'cash' as any,
        balance: '',
        institution: '',
        account_number: '',
        is_default: false,
      })

      setAccounts(prev =>
        prev.map(a => a.id === editingId ? validation.data : a)
      )
      navigate('/', { replace: true })
    } catch (err) {
      console.error('Update account error:', err)
    }
  }

  // Handle delete
  const handleDelete = async (id: string) => {
    try {
      await deleteAccount(id)
      setAccounts(prev => prev.filter(a => a.id !== id))
      navigate('/', { replace: true })
    } catch (err) {
      console.error('Delete account error:', err)
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-md mx-auto text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-navy-600 flex items-center justify-center">
            <svg className="w-8 h-8 text-navy-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path className="stroke-current" d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            </svg>
          </div>
          <h2 className="text-xl font-medium text-foreground mb-2">Sign in to view accounts</h2>
          <p className="text-muted-foreground">Welcome to PaisaMate. Sign in to manage your accounts.</p>
          <div className="mt-4">
            <a href="/auth/signup" className="btn-primary">
              Get Started
            </a>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-navy-500">Accounts</h2>
          <button
            onClick={() => setIsEditing(true)}
            className="btn-primary w-full"
          >
            + Add Account
          </button>
        </div>

        {/* Accounts List */}
        <div className="space-y-3">
          {accounts.map((acct) => (
            <Card key={acct.id} className="p-4">
              <div className="flex items-start gap-3">
                {/* Account icon and type */}
                <div className="w-10 h-10 rounded-md flex-shrink-0 flex items-center justify-center"
                  style={{ backgroundColor: acct.color || '#10b981', color: 'white' }}>
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    {acct.type === 'cash' && (
                      <path
                        className="stroke-current"
                        d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4m5.618-4.405a8 8 0 11-11.384 11.385"
                      />
                    )}
                    {acct.type === 'bank' && (
                      <path
                        className="stroke-current"
                        d="M15 10V19l-5-5m5 2l-3-3m0 0l-3 3m3-3v12a8 8 0 008-8H7z"
                      />
                    )}
                    {acct.type === 'esewa' && (
                      <path
                        className="stroke-current"
                        d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4m8 7h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h8z"
                      />
                    )}
                    {acct.type === 'khalti' && (
                      <path
                        className="stroke-current"
                        d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4m8 7h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h8z"
                      />
                    )}
                    {acct.type === 'ime_pay' && (
                      <path
                        className="stroke-current"
                        d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4M16 7a4 4 0 100 8 4 4 0 000-8z"
                      />
                    )}
                    {acct.type === 'other' && (
                      <path
                        className="stroke-current"
                        d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4"
                      />
                    )}
                  </svg>
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {acct.name}
                  </p>
                  {acct.institution && (
                    <p className="text-xs text-muted-foreground">
                      {acct.institution}
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <p className="text-lg font-bold text-emerald-600">
                    {formatNPRCompact(acct.balance)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {acct.currency || 'NPR'}
                  </p>
                </div>
              </div>

              {/* Action buttons */}
              <div className="mt-3 flex gap-2">
                {acct.is_default && (
                  <span className="text-xs text-emerald-500 font-medium">Default</span>
                )}
                <button
                  onClick={() => handleEdit(acct.id)}
                  className="text-navy-600 hover:text-navy-800 text-sm"
                  title="Edit"
                >
                  <Pencil className="w-3 h-3 mr-1" />
                </button>
                <button
                  onClick={() => handleDelete(acct.id)}
                  className="text-red-600 hover:text-red-500 text-sm"
                  title="Delete"
                >
                  <Trash className="w-3 h-3 mr-1" />
                </button>
              </div>
            </Card>
          ))}
        </div>

        {/* Add/Edit Account Form */}
        {isEditing && (
          <Card className="mt-6 p-4">
            <h3 className="text-sm font-medium text-muted-foreground mb-3">
              {editingId ? 'Edit Account' : 'Add New Account'}
            </h3>

            <Form {...{ ref: undefined }} onSubmit={onSubmit}>
              <FormControl>
                <Label className="form-label">Account Name</Label>
                <Input
                  value={newAccount.name}
                  onChange={(e) => setNewAccount({ ...newAccount, name: e.target.value })}
                  className="input-field"
                  placeholder="e.g., Cash, Primary Bank"
                />
                <FormMessage>{newAccount.name && 'Account name is required'</FormMessage>}
              </FormControl>

              <FormControl>
                <Label className="form-label">Type</Label>
                <Select
                  onValueChange={(e) => setNewAccount({ ...newAccount, type: e.target.value as any })}
                  defaultValue="cash"
                >
                  <SelectValue />
                  <SelectTrigger>
                    <SelectContent>
                      {ACCOUNT_TYPES.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </SelectTrigger>
                </Select>
              </FormControl>

              <FormControl>
                <Label className="form-label">Initial Balance (NPR)</Label>
                <Input
                  type="text"
                  value={newAccount.balance}
                  onChange={(e) => setNewAccount({ ...newAccount, balance: e.target.value })}
                  className="input-field"
                  placeholder="0"
                />
                <FormMessage>{newAccount.balance && 'Enter valid amount'</FormMessage>}
              </FormControl>

              {newAccount.type === 'bank' && (
                <FormControl>
                  <Label className="form-label">Bank Institution</Label>
                  <Input
                    value={newAccount.institution}
                    onChange={(e) => setNewAccount({ ...newAccount, institution: e.target.value })}
                    className="input-field"
                    placeholder="e.g., Nepal Investment Bank"
                  />
                </FormControl>
              )}

              {newAccount.type === 'other' && (
                <FormControl>
                  <Label className="form-label">Account Number</Label>
                  <Input
                    value={newAccount.account_number}
                    onChange={(e) => setNewAccount({ ...newAccount, account_number: e.target.value })}
                    className="input-field"
                    placeholder="e.g., 1234 5678 9012"
                  />
                </FormControl>
              )}

              <FormControl>
                <Label className="form-label">Make Default</Label>
                <Input
                  type="checkbox"
                  checked={newAccount.is_default}
                  onChange={(e) => setNewAccount({ ...newAccount, is_default: e.target.checked })}
                  className="rounded border border-border bg-background px-2 py-1"
                />
              </FormControl>

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false)
                    setEditingId(null)
                    setNewAccount({
                      name: '',
                      type: 'cash' as any,
                      balance: '',
                      institution: '',
                      account_number: '',
                      is_default: false,
                    })
                  }}
                  className="flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors
                           focus-visible:outline-none focus-visible:ring-2
                           focus-visible:ring-ring focus-visible:ring-offset-2
                           bg-navy-50 text-navy-600 hover:bg-navy-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isEditing}
                  className="flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors
                           focus-visible:outline-none focus-visible:ring-2
                           focus-visible:ring-ring focus-visible:ring-offset-2
                           bg-emerald-600 text-emerald-50 hover:bg-emerald-500"
                >
                  {isEditing ? 'Update Account' : 'Add Account'}
                </button>
              </div>
            </Form>
          </Card>
        )}
      </div>
    </div>
  )
}