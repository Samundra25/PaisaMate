import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/lib/hooks/useAuth'
import { getSavingsGoals, getSavingsGoalProgress, createSavingsGoal, updateSavingsGoal, addToSavingsGoal, deleteSavingsGoal } from '@/lib/db/queries'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { createSavingsGoalSchema } from '@/lib/validations/schemas'
import { formatNPR, formatNPRCompact } from '@/lib/utils/currency'
import { SAVINGS_GOAL_ICONS, SAVINGS_GOAL_COLORS } from '@/lib/constants/index'
import { Calendar, X, CheckCircle, Loader2, Pencil, Trash, Target, Shield, Car, Plane, Heart, GraduationCap, Smartphone } from 'lucide-react'
import { Card, Input, Label, Select, SelectItem, SelectTrigger, SelectContent, SelectValue, Form, FormControl, FormLabel, FormMessage } from '@/components/ui'
import { ProgressBar } from '@/components/ui/progress-bar'

export default function SavingsGoalsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()

  // State
  const [goals, setGoals] = useState<any[]>([])
  const [goalProgress, setGoalProgress] = useState<any[]>([])
  const [newGoal, setNewGoal] = useState({
    name: '',
    target_amount: '',
    current_amount: '',
    deadline: '',
    icon: 'smartphone' as any,
    color: '#10b981',
  })

  // Load data
  useEffect(() => {
    async function loadData() {
      if (!user) return
      try {
        const Goals = await getSavingsGoals()
        const progress = await getSavingsGoalProgress()
        setGoals(Goals)
        setGoalProgress(progress)
      } catch (err) {
        console.error('Load savings goals error:', err)
      }
    }
    loadData()
  }, [user])

  // Format amount helper
  const fmt = (amount: number) => formatNPRCompact(amount)

  if (!user) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-md mx-auto text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-navy-600 flex items-center justify-center">
            <svg className="w-8 h-8 text-navy-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path className="stroke-current" d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            </svg>
          </div>
          <h2 className="text-xl font-medium text-foreground mb-2">Sign in to view savings goals</h2>
          <p className="text-muted-foreground">Welcome to PaisaMate. Sign in to set savings goals.</p>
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
          <h2 className="text-xl font-bold text-navy-500">Savings Goals</h2>
          <button
            onClick={() => setNewGoal({
              name: '',
              target_amount: '',
              current_amount: '',
              deadline: '',
              icon: 'smartphone' as any,
              color: '#10b981',
            })}
            className="btn-primary w-full"
          >
            + Create Goal
          </button>
        </div>

        {/* Goals Summary */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 mb-6">
          {goalProgress.map((gp) => (
            <Card key={gp.goal.id} className="p-4">
              <div className="flex items-baseline space-x-2">
                {/* Goal icon */}
                <div className="w-10 h-10 rounded-md flex-shrink-0 flex items-center justify-center"
                  style={{ backgroundColor: gp.goal.color || '#10b981', color: 'white' }}>
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    {gp.goal.icon === 'smartphone' && (
                      <path
                        className="stroke-current"
                        d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4m5.618-4.405a8 8 0 11-11.384 11.385"
                      />
                    )}
                    {gp.goal.icon === 'shield' && (
                      <path
                        className="stroke-current"
                        d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4m8 7h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h8z"
                      />
                    )}
                    {gp.goal.icon === 'piggy-bank' && (
                      <path
                        className="stroke-current"
                        d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4M16 7a4 4 0 100 8 4 4 0 000-8z"
                      />
                    )}
                    {gp.goal.icon === 'target' && (
                      <path
                        className="stroke-current"
                        d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4M16 7a4 4 0 100 8 4 4 0 000-8zM12 3v18M4.93 4.93l1.414 1.414M1 12.93l1.414 1.414M9.9 17.93l1.414 1.414M17.5 12.93l1.414 1.414M20.66 4.93l1.414 1.414M8 8l1.414 1.414M18 8l1.414 1.414M2 2l1.414 1.414M2 22l1.414 1.414M22 2l1.414 1.414M22 22l1.414-1.414M2 22L2 2"
                      />
                    )}
                    {gp.goal.icon === 'car' && (
                      <path
                        className="stroke-current"
                        d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4M16 7a4 4 0 100 8 4 4 0 000-8zM12 3v18M5 5h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2H19l-7-7l-7 7H5z"
                      />
                    )}
                    {gp.goal.icon === 'plane' && (
                      <path
                        className="stroke-current"
                        d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4M16 7a4 4 0 100 8 4 4 0 000-8zM12 3v11l3 5-3 5M5 5 1 1 5 5zM17 5 23 5a2 2 0 002-2H5a2 2 0 00-2 2v4l2 2m4 0l2 2m-4-4l2 2m8-8l2 2m-8 2l2-2m8-8l-2-2M5 15a2 2 0 002 2h6a2 2 0 002-2h6a2 2 0 002-2h2m-2-5h2m0 8h2m-6-8h2m6 8h2"
                      />
                    )}
                    {gp.goal.icon === 'heart' && (
                      <path
                        className="stroke-current"
                        d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4m5.618-4.405a8 8 0 11-11.384 11.385"
                      />
                    )}
                    {gp.goal.icon === 'graduation-cap' && (
                      <path
                        className="stroke-current"
                        d="M12 7v6l4 4m4-4V7a4 4 0 0 0-8 0v4l4-4M15 9l-6 6m0 0l6 6m-6-6v12l-6-6M6 12a6 6 0 0112 0v6h6v-6z"
                      />
                    )}
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    {gp.goal.name}
                  </p>
                  <p className="text-xs text-muted-foreground truncate" title={gp.goal.name}>
                    {gp.goal.name.substring(0, 20) + (gp.goal.name.length > 20 ? '...' : '')}
                  </p>
                </div>
              </div>

              {/* Progress bar */}
              <ProgressBar
                value={gp.progress_percentage}
                className="mt-2"
              />

              {/* Stats */}
              <div className="mt-3 text-sm">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Saved:</span>
                  <span>{fmt(gp.current_amount)}</span>
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Target:</span>
                  <span>{fmt(gp.target_amount)}</span>
                </div>
              </div>

              {/* Alert / Status */}
              <div className="mt-2 px-2 py-1 rounded-md text-xs font-medium
                       {gp.progress_percentage >= 100 && 'bg-emerald-100 text-emerald-800'}
                       {gp.progress_percentage >= 80 && 'bg-emerald-100/80 text-emerald-800'}
                       {gp.progress_percentage < 80 && 'bg-navy-100 text-navy-800'}">
                {gp.progress_percentage >= 100 ? 'Goal Achieved!' : gp.progress_percentage >= 80 ? 'Almost There!' : 'Saving'}
              </div>

              {/* Days remaining */}
              {gp.days_remaining !== null && (
                <div className="mt-1 text-xs text-muted-foreground">
                  {gp.days_remaining > 0 ? `${gp.days_remaining}d remaining` : 'Deadline passed'}
                </div>
              )}

              {/* Action buttons */}
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => {
                    const amount = Math.floor(Math.random() * 1000) + 100
                    addToSavingsGoal(gp.goal.id, amount)
                      .then(() => loadData())
                      .catch(console.error)
                  }}
                  className="flex-1 rounded-md px-2 py-1 text-xs font-medium transition-colors
                           focus-visible:outline-none focus-visible:ring-2
                           focus-visible:ring-ring focus-visible:ring-offset-2
                           bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                  title="Add Contribution"
                >
                  + Add
                </button>
                <button
                  onClick={() => handleEdit(gp.goal.id)}
                  className="text-navy-600 hover:text-navy-800 text-sm"
                  title="Edit"
                >
                  <Pencil className="w-3 h-3 mr-1" />
                </button>
                <button
                  onClick={() => handleDelete(gp.goal.id)}
                  className="text-red-600 hover:text-red-500 text-sm"
                  title="Delete"
                >
                  <Trash className="w-3 h-3 mr-1" />
                </button>
              </div>
            </Card>
          ))}
        </div>

        {/* Add/Edit Goal Form */}
        {(() => {
          if (!newGoal.id && isEditing) return null
          return (
            <Card className="mt-6 p-4">
              <h3 className="text-sm font-medium text-muted-foreground mb-3">
                {newGoal.id ? 'Edit Savings Goal' : 'Create New Savings Goal'}
              </h3>

              <Form {...{ ref: undefined }} onSubmit={async (data) => {
                try {
                  const validation = createSavingsGoalSchema.safeParse(data)

                  if (!validation.success) {
                    return
                  }

                  if (newGoal.id) {
                    await updateSavingsGoal(newGoal.id, {
                      name: validation.data.name,
                      target_amount: validation.data.target_amount,
                      current_amount: validation.data.current_amount,
                      deadline: validation.data.deadline,
                      icon: validation.data.icon,
                      color: validation.data.color,
                    })
                  } else {
                    await createSavingsGoal({
                      name: validation.data.name,
                      target_amount: validation.data.target_amount,
                      current_amount: validation.data.current_amount || 0,
                      deadline: validation.data.deadline,
                      icon: validation.data.icon,
                      color: validation.data.color,
                    })
                  }

                  setNewGoal({
                    name: '',
                    target_amount: '',
                    current_amount: '',
                    deadline: '',
                    icon: 'smartphone' as any,
                    color: '#10b981',
                  })

                  navigate('/savings', { replace: true })
                } catch (err) {
                  console.error('Savings goal error:', err)
                }
              }}>
                <FormControl>
                  <Label className="form-label">Goal Name</Label>
                  <Input
                    value={newGoal.name}
                    onChange={(e) => setNewGoal({ ...newGoal, name: e.target.value })}
                    className="input-field"
                    placeholder="e.g., Emergency Fund, New Phone"
                  />
                  <FormMessage>{newGoal.name && 'Goal name is required'</FormMessage>}
                </FormControl>

                <FormControl>
                  <Label className="form-label">Target Amount (NPR)</Label>
                  <Input
                    type="text"
                    value={newGoal.target_amount}
                    onChange={(e) => setNewGoal({ ...newGoal, target_amount: e.target.value })}
                    className="input-field"
                    placeholder="0"
                  />
                  <FormMessage>{newGoal.target_amount && 'Enter valid amount'</FormMessage>}
                </FormControl>

                <FormControl>
                  <Label className="form-label">Current Amount (NPR)</Label>
                  <Input
                    type="text"
                    value={newGoal.current_amount}
                    onChange={(e) => setNewGoal({ ...newGoal, current_amount: e.target.value })}
                    className="input-field"
                    placeholder="0"
                  />
                  <FormMessage>{newGoal.current_amount && 'Enter valid amount'</FormMessage>}
                </FormControl>

                <FormControl>
                  <Label className="form-label">Deadline</Label>
                  <Input
                    type="date"
                    value={newGoal.deadline}
                    onChange={(e) => setNewGoal({ ...newGoal, deadline: e.target.value })}
                    className="input-field"
                  />
                </FormControl>

                <FormControl>
                  <Label className="form-label">Icon</Label>
                  <Select
                    onValueChange={(e) => setNewGoal({ ...newGoal, icon: e.target.value as any })}
                    defaultValue="smartphone"
                  >
                    <SelectValue />
                    <SelectTrigger>
                      <SelectContent>
                        {SAVINGS_GOAL_ICONS.map((icon) => (
                          <SelectItem key={icon} value={icon}>
                            {icon}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </SelectTrigger>
                  </Select>
                </FormControl>

                <FormControl>
                  <Label className="form-label">Color</Label>
                  <Input
                    type="color"
                    value={newGoal.color}
                    onChange={(e) => setNewGoal({ ...newGoal, color: e.target.value })}
                    className="input-field input-color"
                  />
                </FormControl>

                <div className="flex gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setNewGoal({
                        name: '',
                        target_amount: '',
                        current_amount: '',
                        deadline: '',
                        icon: 'smartphone' as any,
                        color: '#10b981',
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
                    className="flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors
                             focus-visible:outline-none focus-visible:ring-2
                             focus-visible:ring-ring focus-visible:ring-offset-2
                             bg-emerald-600 text-emerald-50 hover:bg-emerald-500"
                  >
                    {newGoal.id ? 'Update Goal' : 'Create Goal'}
                  </button>
                </div>
              </Form>
            </Card>
          )
        })()}
      </div>
    </div>
  )
}