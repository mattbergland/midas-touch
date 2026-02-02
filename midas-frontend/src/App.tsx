import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Search, TrendingUp, TrendingDown, Minus, BookOpen, Users, Building2, ExternalLink, ChevronRight, BarChart3, Star } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

interface Investor {
  id: string
  name: string
  currentFirm: string
  firms: string[]
  notableDeals: string[]
  rankings: Record<string, number>
  bio: string
  featured?: boolean
  linkedin?: string
}

interface Playbook {
  id: string
  title: string
  author: string
  type: string
  topics: string[]
  readTime: string
  keyTakeaways: string[]
  framework: {
    name: string
    steps: string[]
  }
  actionableInsights: string[]
  quote: string
  sourceUrl: string
}

interface Story {
  id: string
  title: string
  investor: string
  summary: string
  year: number
  returnMultiple: string
  lessons: string[]
}

interface Stats {
  totalInvestors: number
  totalYears: number
  totalFirms: number
  yearsRange: string
  topConsistent: { name: string; yearsOnList: number }[]
}

function App() {
  const [investors, setInvestors] = useState<Investor[]>([])
  const [playbooks, setPlaybooks] = useState<Playbook[]>([])
  const [stories, setStories] = useState<Story[]>([])
  const [stats, setStats] = useState<Stats | null>(null)
  const [years, setYears] = useState<string[]>([])
  const [selectedInvestor, setSelectedInvestor] = useState<Investor | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedYear, setSelectedYear] = useState<string>('all')
  const [showAllInvestors, setShowAllInvestors] = useState(false)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'tracker' | 'playbooks' | 'stories'>('tracker')
  const [selectedResource, setSelectedResource] = useState<Playbook | null>(null)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [investorsRes, playbooksRes, storiesRes, statsRes, yearsRes] = await Promise.all([
        fetch(`${API_URL}/api/investors`),
        fetch(`${API_URL}/api/playbooks`),
        fetch(`${API_URL}/api/stories`),
        fetch(`${API_URL}/api/stats`),
        fetch(`${API_URL}/api/years`)
      ])
      const investorsData = await investorsRes.json()
      const playbooksData = await playbooksRes.json()
      const storiesData = await storiesRes.json()
      const statsData = await statsRes.json()
      const yearsData = await yearsRes.json()
      setInvestors(investorsData.investors)
      setPlaybooks(playbooksData.playbooks)
      setStories(storiesData.stories)
      setStats(statsData)
      setYears(yearsData.years)
      setLoading(false)
    } catch (error) {
      console.error('Error fetching data:', error)
      setLoading(false)
    }
  }

  const getTop40Ids = () => {
    const sorted = [...investors].sort((a, b) => {
      const bestA = Math.min(...Object.values(a.rankings))
      const bestB = Math.min(...Object.values(b.rankings))
      return bestA - bestB
    })
    return new Set(sorted.slice(0, 40).map(inv => inv.id))
  }

  const top40Ids = getTop40Ids()

  const filteredInvestors = investors.filter(inv => {
    const matchesSearch = inv.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.currentFirm.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesYear = selectedYear === 'all' || inv.rankings[selectedYear]
    const matchesTop40 = showAllInvestors || top40Ids.has(inv.id)
    return matchesSearch && matchesYear && matchesTop40
  })

  const getRankChange = (investor: Investor) => {
    const sortedYears = Object.keys(investor.rankings).sort()
    if (sortedYears.length < 2) return null
    const lastYear = sortedYears[sortedYears.length - 1]
    const prevYear = sortedYears[sortedYears.length - 2]
    return investor.rankings[prevYear] - investor.rankings[lastYear]
  }

  const getChartData = (investor: Investor) => {
    return years.map(year => ({
      year,
      rank: investor.rankings[year] || null
    })).filter(d => d.rank !== null)
  }

  const getBestRank = (investor: Investor) => {
    return Math.min(...Object.values(investor.rankings))
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-gray-900 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  const navItems = [
    { id: 'tracker', label: 'Investors', icon: Users },
    { id: 'playbooks', label: 'Resources', icon: BookOpen },
    { id: 'stories', label: 'Stories', icon: Star },
  ]

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside className="w-56 bg-white border-r border-gray-200 flex flex-col fixed h-full">
        <div className="p-5 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gray-900 rounded flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            <span className="font-semibold text-gray-900 text-lg">Midas</span>
          </div>
        </div>
        <nav className="flex-1 p-3">
          <div className="space-y-1">
            {navItems.map(item => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as 'tracker' | 'playbooks' | 'stories')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === item.id ? 'bg-gray-100 text-gray-900' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <item.icon className="w-5 h-5" />
                {item.label}
              </button>
            ))}
          </div>
        </nav>
        {stats && (
          <div className="p-4 border-t border-gray-200">
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Investors</span>
                <span className="font-medium text-gray-900">{stats.totalInvestors}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Years tracked</span>
                <span className="font-medium text-gray-900">{stats.totalYears}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Firms</span>
                <span className="font-medium text-gray-900">{stats.totalFirms}</span>
              </div>
            </div>
          </div>
        )}
      </aside>
      <main className="flex-1 ml-56">
        <header className="bg-white border-b border-gray-200 px-8 py-4 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold text-gray-900">
              {activeTab === 'tracker' && 'Investor Tracker'}
              {activeTab === 'playbooks' && 'Resources'}
              {activeTab === 'stories' && 'Featured Stories'}
            </h1>
            <p className="text-sm text-gray-500">Forbes Midas List 2015-2025</p>
          </div>
        </header>
        <div className="p-8">
          {activeTab === 'tracker' && (
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input placeholder="Search investors or firms..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10 bg-white border-gray-200" />
                </div>
                <Select value={selectedYear} onValueChange={setSelectedYear}>
                  <SelectTrigger className="w-40 bg-white border-gray-200"><SelectValue placeholder="Filter by year" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Years</SelectItem>
                    {years.map(year => (<SelectItem key={year} value={year}>{year}</SelectItem>))}
                  </SelectContent>
                </Select>
                <Button variant="outline" size="sm" onClick={() => setShowAllInvestors(!showAllInvestors)} className="border-gray-200 text-gray-700">
                  {showAllInvestors ? 'Top 40' : 'Show All'}
                </Button>
              </div>
              <div className="grid lg:grid-cols-5 gap-6">
                <div className="lg:col-span-2">
                  <Card className="border-gray-200 shadow-sm">
                    <CardHeader className="pb-3 border-b border-gray-100">
                      <CardTitle className="text-base font-medium text-gray-900">
                        {showAllInvestors ? 'All Investors' : 'Midas Top 40'}
                        <span className="ml-2 text-gray-400 font-normal">({filteredInvestors.length})</span>
                      </CardTitle>
                    </CardHeader>
                    <ScrollArea className="h-[calc(100vh-280px)]">
                      {filteredInvestors.map(investor => {
                        const rankChange = getRankChange(investor)
                        const bestRank = getBestRank(investor)
                        return (
                          <div key={investor.id} className={`px-4 py-3 border-b border-gray-100 cursor-pointer transition-colors ${selectedInvestor?.id === investor.id ? 'bg-gray-50' : 'hover:bg-gray-50'}`} onClick={() => setSelectedInvestor(investor)}>
                            <div className="flex items-center justify-between">
                              <div className="flex-1 min-w-0">
                                <h3 className="font-medium text-gray-900 truncate">{investor.name}</h3>
                                <p className="text-sm text-gray-500 truncate">{investor.currentFirm}</p>
                              </div>
                              <div className="flex items-center gap-3 ml-4">
                                <div className="text-right">
                                  <p className="text-sm font-medium text-gray-900">#{bestRank}</p>
                                  {rankChange !== null && (
                                    <span className={`flex items-center justify-end text-xs ${rankChange > 0 ? 'text-green-600' : rankChange < 0 ? 'text-red-500' : 'text-gray-400'}`}>
                                      {rankChange > 0 ? <TrendingUp className="w-3 h-3 mr-0.5" /> : rankChange < 0 ? <TrendingDown className="w-3 h-3 mr-0.5" /> : <Minus className="w-3 h-3 mr-0.5" />}
                                      {rankChange > 0 ? `+${rankChange}` : rankChange}
                                    </span>
                                  )}
                                </div>
                                <ChevronRight className="w-4 h-4 text-gray-300" />
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </ScrollArea>
                  </Card>
                </div>
                <div className="lg:col-span-3">
                  {selectedInvestor ? (
                    <Card className="border-gray-200 shadow-sm">
                      <CardHeader className="border-b border-gray-100">
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="text-xl font-semibold text-gray-900">{selectedInvestor.name}</CardTitle>
                            <CardDescription className="flex items-center gap-1.5 mt-1 text-gray-500">
                              <Building2 className="w-4 h-4" />{selectedInvestor.currentFirm}
                            </CardDescription>
                          </div>
                          {selectedInvestor.linkedin && (
                            <Button variant="outline" size="sm" className="border-gray-200 text-gray-700 hover:bg-gray-50" onClick={() => window.open(selectedInvestor.linkedin, '_blank')}>
                              <ExternalLink className="w-4 h-4 mr-1.5" />LinkedIn
                            </Button>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5 mt-3">
                          {selectedInvestor.notableDeals.map(deal => (<Badge key={deal} variant="secondary" className="bg-gray-100 text-gray-700 font-normal">{deal}</Badge>))}
                        </div>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-6">
                        <p className="text-gray-600 text-sm leading-relaxed">{selectedInvestor.bio}</p>
                        <div>
                          <h4 className="text-sm font-medium text-gray-900 mb-4">Ranking History</h4>
                          <div className="h-56 bg-gray-50 rounded-lg p-4">
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={getChartData(selectedInvestor)}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                <XAxis dataKey="year" tick={{ fontSize: 12, fill: '#6b7280' }} axisLine={{ stroke: '#e5e7eb' }} tickLine={false} />
                                <YAxis reversed domain={[1, 100]} tick={{ fontSize: 12, fill: '#6b7280' }} axisLine={{ stroke: '#e5e7eb' }} tickLine={false} />
                                <Tooltip formatter={(value: number) => [`#${value}`, 'Rank']} labelFormatter={(label) => `Year: ${label}`} contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px', fontSize: '12px' }} />
                                <Line type="monotone" dataKey="rank" stroke="#f97316" strokeWidth={2} dot={{ fill: '#f97316', strokeWidth: 0, r: 4 }} activeDot={{ fill: '#f97316', strokeWidth: 0, r: 6 }} />
                              </LineChart>
                            </ResponsiveContainer>
                          </div>
                        </div>
                        <div>
                          <h4 className="text-sm font-medium text-gray-900 mb-3">Year-by-Year</h4>
                          <div className="flex flex-wrap gap-2">
                            {Object.entries(selectedInvestor.rankings).sort(([a], [b]) => a.localeCompare(b)).map(([year, rank]) => (
                              <div key={year} className="text-center px-3 py-2 bg-gray-50 rounded-md">
                                <p className="text-xs text-gray-500">{year}</p>
                                <p className="font-medium text-gray-900">#{rank}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ) : (
                    <Card className="border-gray-200 shadow-sm h-full flex items-center justify-center min-h-[400px]">
                      <CardContent className="text-center py-12">
                        <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <h3 className="text-base font-medium text-gray-900">Select an investor</h3>
                        <p className="text-sm text-gray-500 mt-1">Click on an investor to view their profile</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            </div>
          )}
          {activeTab === 'playbooks' && (
            <div className="space-y-6">
              <p className="text-gray-500">Actionable frameworks and insights from the world's best investors</p>
              <div className="grid lg:grid-cols-5 gap-6">
                <div className="lg:col-span-2">
                  <Card className="border-gray-200 shadow-sm">
                    <CardHeader className="pb-3 border-b border-gray-100">
                      <CardTitle className="text-base font-medium text-gray-900">
                        Frameworks & Playbooks
                        <span className="ml-2 text-gray-400 font-normal">({playbooks.length})</span>
                      </CardTitle>
                    </CardHeader>
                    <ScrollArea className="h-[calc(100vh-280px)]">
                      {playbooks.map(playbook => (
                        <div key={playbook.id} className={`px-4 py-3 border-b border-gray-100 cursor-pointer transition-colors ${selectedResource?.id === playbook.id ? 'bg-gray-50' : 'hover:bg-gray-50'}`} onClick={() => setSelectedResource(playbook)}>
                          <div className="flex items-center justify-between">
                            <div className="flex-1 min-w-0">
                              <h3 className="font-medium text-gray-900 truncate">{playbook.title}</h3>
                              <p className="text-sm text-gray-500 truncate">by {playbook.author}</p>
                            </div>
                            <div className="flex items-center gap-3 ml-4">
                              <Badge variant="outline" className="text-xs font-normal border-gray-200 text-gray-500">{playbook.readTime}</Badge>
                              <ChevronRight className="w-4 h-4 text-gray-300" />
                            </div>
                          </div>
                        </div>
                      ))}
                    </ScrollArea>
                  </Card>
                </div>
                <div className="lg:col-span-3">
                  {selectedResource ? (
                    <Card className="border-gray-200 shadow-sm">
                      <CardHeader className="border-b border-gray-100">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant="outline" className="text-xs font-normal border-gray-200 text-gray-700 bg-gray-50">{selectedResource.type}</Badge>
                              <Badge variant="outline" className="text-xs font-normal border-gray-200 text-gray-500">{selectedResource.readTime}</Badge>
                            </div>
                            <CardTitle className="text-xl font-semibold text-gray-900">{selectedResource.title}</CardTitle>
                            <CardDescription className="mt-1 text-gray-500">by {selectedResource.author}</CardDescription>
                          </div>
                          <Button variant="outline" size="sm" className="border-gray-200 text-gray-700 hover:bg-gray-50" onClick={() => window.open(selectedResource.sourceUrl, '_blank')}>
                            <ExternalLink className="w-4 h-4 mr-1.5" />Source
                          </Button>
                        </div>
                        <div className="flex flex-wrap gap-1.5 mt-3">
                          {selectedResource.topics.map(topic => (<Badge key={topic} variant="secondary" className="bg-gray-100 text-gray-700 font-normal">{topic}</Badge>))}
                        </div>
                      </CardHeader>
                      <CardContent className="pt-6 space-y-6">
                        <div className="bg-gray-50 rounded-lg p-4 border-l-4 border-gray-900">
                          <p className="text-gray-700 italic text-sm">"{selectedResource.quote}"</p>
                        </div>
                        <div>
                          <h4 className="text-sm font-medium text-gray-900 mb-3">Key Takeaways</h4>
                          <ul className="space-y-2">
                            {selectedResource.keyTakeaways.map((takeaway, idx) => (
                              <li key={idx} className="flex items-start gap-2 text-sm text-gray-600">
                                <span className="w-5 h-5 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center text-xs font-medium flex-shrink-0 mt-0.5">{idx + 1}</span>
                                {takeaway}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <Separator />
                        <div>
                          <h4 className="text-sm font-medium text-gray-900 mb-3">{selectedResource.framework.name}</h4>
                          <div className="space-y-2">
                            {selectedResource.framework.steps.map((step, idx) => (
                              <div key={idx} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                                <span className="w-6 h-6 rounded bg-gray-900 text-white flex items-center justify-center text-xs font-medium flex-shrink-0">{idx + 1}</span>
                                <p className="text-sm text-gray-700">{step}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                        <Separator />
                        <div>
                          <h4 className="text-sm font-medium text-gray-900 mb-3">Actionable Insights</h4>
                          <ul className="space-y-2">
                            {selectedResource.actionableInsights.map((insight, idx) => (
                              <li key={idx} className="flex items-start gap-2 text-sm text-gray-600">
                                <span className="text-gray-400 mt-0.5">→</span>
                                {insight}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </CardContent>
                    </Card>
                  ) : (
                    <Card className="border-gray-200 shadow-sm h-full flex items-center justify-center min-h-[400px]">
                      <CardContent className="text-center py-12">
                        <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <h3 className="text-base font-medium text-gray-900">Select a resource</h3>
                        <p className="text-sm text-gray-500 mt-1">Click on a framework to view its details</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            </div>
          )}
          {activeTab === 'stories' && (
            <div className="space-y-6">
              <p className="text-gray-500">Legendary deals and the investors behind them</p>
              <div className="grid md:grid-cols-2 gap-5">
                {stories.map(story => (
                  <Card key={story.id} className="border-gray-200 shadow-sm overflow-hidden">
                    <div className="bg-gray-900 px-5 py-4">
                      <div className="flex items-center justify-between">
                        <Badge className="bg-white/10 text-white border-0 font-normal">{story.year}</Badge>
                        <span className="text-lg font-semibold text-white">{story.returnMultiple}</span>
                      </div>
                      <h3 className="text-lg font-semibold text-white mt-2">{story.title}</h3>
                      <p className="text-gray-400 text-sm">by {story.investor}</p>
                    </div>
                    <CardContent className="pt-4">
                      <p className="text-sm text-gray-600 mb-4">{story.summary}</p>
                      <Separator className="my-4" />
                      <div>
                        <h4 className="text-sm font-medium text-gray-900 mb-2">Key Lessons</h4>
                        <ul className="space-y-1.5">
                          {story.lessons.map((lesson, idx) => (<li key={idx} className="text-sm text-gray-600 flex items-start gap-2"><span className="text-gray-400 mt-0.5">-</span>{lesson}</li>))}
                        </ul>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default App
