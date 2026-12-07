import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Search, Plus, Edit, Trash2, Loader2 } from 'lucide-react'
import { DialogModal, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from '@/components/ui/label'
import { dataApi } from '@/lib/api'
import api from '@/lib/api'

interface College {
  college_id: number
  college_name: string
}

interface Teacher {
  teacher_id: number
  teacher_code: string
  name: string
  gender: string
  phone?: string
  email?: string
  department?: string
  title: string
  status: number
  college_id?: number
  college_name?: string
}

export default function TeacherManager() {
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 10

  const [data, setData] = useState<Teacher[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null)
  const [colleges, setColleges] = useState<College[]>([])
  const [formData, setFormData] = useState({
    teacher_code: '',
    name: '',
    gender: '男',
    phone: '',
    email: '',
    department: '',
    title: '讲师',
    college_id: 1,
  })

  useEffect(() => {
    dataApi.getColleges({ pageSize: 100 }).then(res => {
      if (res.data.success && res.data.data) setColleges(res.data.data)
    })
  }, [])

  const fetchData = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await dataApi.getTeachers({
        page,
        pageSize,
        search: searchQuery || undefined
      })
      if (response.data.success) {
        setData(response.data.data || [])
        setTotal(response.data.total || 0)
      } else {
        setError(response.data.error || '获取数据失败')
        setData([])
        setTotal(0)
      }
    } catch (err: any) {
      console.error('请求失败:', err)
      setError('网络错误')
      setData([])
      setTotal(0)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [page, searchQuery])

  const resetForm = () => {
    setFormData({
      teacher_code: '',
      name: '',
      gender: '男',
      phone: '',
      email: '',
      department: '',
      title: '讲师',
    })
    setEditingTeacher(null)
  }

  const handleAdd = () => {
    resetForm()
    setDialogOpen(true)
  }

  const handleEdit = (teacher: Teacher) => {
    setEditingTeacher(teacher)
    setFormData({
      teacher_code: teacher.teacher_code,
      name: teacher.name,
      gender: teacher.gender,
      phone: teacher.phone || '',
      email: teacher.email || '',
      department: teacher.department || '',
      title: teacher.title || '讲师',
      college_id: teacher.college_id || 1,
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!formData.name.trim()) { alert('请输入姓名'); return }
    if (!formData.teacher_code.trim()) { alert('请输入工号'); return }

    try {
      let response
      if (editingTeacher) {
        response = await api.put(`/teachers/${editingTeacher.teacher_id}`, formData)
      } else {
        response = await api.post('/teachers', formData)
      }
      if (response.data.success) {
        alert(editingTeacher ? '修改成功！' : '新增成功！')
        setDialogOpen(false)
        fetchData()
      } else {
        alert('操作失败：' + (response.data.error || '未知错误'))
      }
    } catch (err: any) {
      alert('操作失败：' + (err.response?.data?.error || err.message))
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这条数据吗？')) return
    try {
      const response = await api.delete(`/teachers/${id}`)
      if (response.data.success) {
        alert('删除成功！')
        fetchData()
      } else {
        alert('删除失败：' + (response.data.error || '未知错误'))
      }
    } catch (err: any) {
      alert('删除失败：' + (err.response?.data?.error || err.message))
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">教师信息管理</h2>
        <p className="text-muted-foreground">
          管理教师信息，支持新增、编辑、删除操作（共{total}条数据）
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>教师列表</CardTitle>
          <CardDescription>
            管理教师基本信息，包括工号、姓名、职称、部门等
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="搜索姓名或工号..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button onClick={handleAdd}>
              <Plus className="mr-2 h-4 w-4" />
              新增教师
            </Button>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-600">错误: {error}</p>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <span className="ml-2">加载中...</span>
            </div>
          ) : (
            <>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>工号</TableHead>
                      <TableHead>姓名</TableHead>
                      <TableHead>性别</TableHead>
                      <TableHead>学院</TableHead>
                      <TableHead>职称</TableHead>
                      <TableHead>手机号</TableHead>
                      <TableHead>邮箱</TableHead>
                      <TableHead>操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data && data.length > 0 ? (
                      data.map((row) => (
                        <TableRow key={row.teacher_id}>
                          <TableCell>{row.teacher_id}</TableCell>
                          <TableCell>{row.teacher_code}</TableCell>
                          <TableCell>{row.name}</TableCell>
                          <TableCell>{row.gender}</TableCell>
                          <TableCell>{row.college_name || '-'}</TableCell>
                          <TableCell>{row.title || '-'}</TableCell>
                          <TableCell>{row.phone || '-'}</TableCell>
                          <TableCell>{row.email || '-'}</TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => handleEdit(row)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => handleDelete(row.teacher_id)}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={9} className="text-center text-muted-foreground">
                          {error ? '数据加载失败' : '暂无数据'}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* 分页 */}
              {total > pageSize && (
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-muted-foreground">
                    共 {total} 条数据，第 {page} / {Math.ceil(total / pageSize)} 页
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1}
                    >
                      上一页
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(p => Math.min(Math.ceil(total / pageSize), p + 1))}
                      disabled={page >= Math.ceil(total / pageSize)}
                    >
                      下一页
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* 新增/编辑对话框 */}
      <DialogModal open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingTeacher ? '编辑教师信息' : '新增教师'}
            </DialogTitle>
            <DialogDescription>
              请填写教师信息，带*号的是必填项
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="teacher_code">工号 *</Label>
                <Input
                  id="teacher_code"
                  value={formData.teacher_code}
                  onChange={(e) => setFormData({ ...formData, teacher_code: e.target.value })}
                  placeholder="例如: T2024001"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">姓名 *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="请输入姓名"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="gender">性别</Label>
                <select
                  value={formData.gender}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                  className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="男">男</option>
                  <option value="女">女</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">手机号</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="请输入手机号"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">邮箱</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="例如: teacher@edu.cn"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="college_id">学院</Label>
                <select
                  id="college_id"
                  value={formData.college_id}
                  onChange={(e) => setFormData({ ...formData, college_id: Number(e.target.value) })}
                  className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {colleges.map(c => (
                    <option key={c.college_id} value={c.college_id}>{c.college_name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="title">职称</Label>
                <select
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <option value="教授">教授</option>
                  <option value="副教授">副教授</option>
                  <option value="讲师">讲师</option>
                  <option value="助教">助教</option>
                </select>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSave}>
              {editingTeacher ? '保存' : '新增'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogModal>
    </div>
  )
}
