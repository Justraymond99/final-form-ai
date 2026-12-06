import { ProgressRing } from "@/components/ProgressRing";
import { StatsCard } from "@/components/StatsCard";
import { QuickActions } from "@/components/QuickActions";
import { TodayStreak } from "@/components/TodayStreak";
import { NextWorkout } from "@/components/NextWorkout";
import { Navigation } from "@/components/Navigation";
import { AIChatbot } from "@/components/AIChatbot";
import { AIRecoveryPlanner } from "@/components/AIRecoveryPlanner";
import { OnboardingFlow } from "@/components/OnboardingFlow";
import { FeatureTour } from "@/components/FeatureTour";
import { AdvancedAIFeatures } from "@/components/AdvancedAIFeatures";
import { ContentLibrary } from "@/components/ContentLibrary";
import { UserFeedback } from "@/components/UserFeedback";
import { WeeklyInsights } from "@/components/WeeklyInsights";
import { RecoveryCoach } from "@/components/RecoveryCoach";
import { WeeklyCoachInsights } from "@/components/WeeklyCoachInsights";
import { DashboardSkeleton } from "@/components/DashboardSkeleton";
import { StreakProtection } from "@/components/StreakProtection";
import { useProfile } from "@/hooks/useProfile";
import { useDailyTracking } from "@/hooks/useDailyTracking";
import { useWorkouts } from "@/hooks/useWorkouts";
import { useMultiWeekPlans } from "@/hooks/useMultiWeekPlans";
import { useSecureAuth } from "@/hooks/useSecureAuth";
import { useNotifications } from "@/hooks/useNotifications";
import { useAnalytics } from "@/hooks/useAnalytics";
import { useToast } from "@/hooks/use-toast";
import { ManualStepsDialog } from "@/components/ManualStepsDialog";
import { ManualMeditationDialog } from "@/components/ManualMeditationDialog";
import { ManualCalorieDialog } from "@/components/ManualCalorieDialog";
import { ManualWaterDialog } from "@/components/ManualWaterDialog";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { 
  Flame, 
  Droplets, 
  Brain, 
  Zap, 
  Target,
  TrendingUp,
  Award,
  Clock,
  Dumbbell,
  Heart,
  Home,
  Play,
  FolderOpen,
  ChevronRight
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { formatLabel } from "@/lib/utils";

const Index = () => {
  const { profile, loading: profileLoading } = useProfile();
  const { data: dailyData, updateSteps, updateMeditation } = useDailyTracking();
  const { templates, recentWorkouts } = useWorkouts();
  const { workoutPlans } = useMultiWeekPlans();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [actualCalories, setActualCalories] = useState(0);
  const { user } = useSecureAuth();
  const { initializeNotifications } = useNotifications();
  const { track } = useAnalytics();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showFeatureTour, setShowFeatureTour] = useState(false);
  const [showAdvancedAI, setShowAdvancedAI] = useState(false);
  const [showContentLibrary, setShowContentLibrary] = useState(false);
  const [onboardingJustCompleted, setOnboardingJustCompleted] = useState(false);
  
  // Check if user needs onboarding
  useEffect(() => {
    const onboardingCompleted = localStorage.getItem('onboarding_completed');
    if (!profileLoading && !onboardingCompleted) {
      setShowOnboarding(true);
    }
  }, [profileLoading]);
  
  // Initialize notifications on mount
  useEffect(() => {
    initializeNotifications();
  }, [initializeNotifications]);
  
  // Fetch actual calories from food_logs
  useEffect(() => {
    const fetchCalories = async () => {
      if (!user) return;
      
      const today = new Date().toISOString().split('T')[0];
      try {
        const { data, error } = await supabase
          .from('food_logs')
          .select('calories')
          .eq('user_id', user.id)
          .gte('logged_at', `${today}T00:00:00`)
          .lt('logged_at', `${today}T23:59:59`);

        if (error) throw error;
        
        const totalCalories = data?.reduce((total, food) => total + (food.calories || 0), 0) || 0;
        setActualCalories(totalCalories);
      } catch (error) {
        console.error('Error fetching calories:', error);
      }
    };

    fetchCalories();
    
    // Refresh calories when page comes into focus
    const handleFocus = () => fetchCalories();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [user]);
  
  // Get time-based greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const firstName = profile?.display_name?.split(' ')[0] || 'there';
  
  // Use real data from database - starts at 0 and updates with user activity
  const todayProgress = {
    calories: { 
      current: actualCalories, // Use actual calories from food_logs
      target: 2200 // Default for now
    },
    water: { 
      current: Math.round((dailyData?.water_intake_ml || 0) / 250), // Convert to glasses
      target: 8 
    },
    meditation: { 
      current: dailyData?.meditation_minutes || 0, 
      target: 20 
    },
    steps: { 
      current: dailyData?.steps || 0, 
      target: 10000 
    }
  };

  // Get next workout based on day rotation
  const getDayOfWeek = () => {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    return days[new Date().getDay()];
  };

  const getNextWorkout = () => {
    const today = getDayOfWeek();
    
    // Find workout scheduled for today
    const todaysWorkout = templates.find(template => {
      const templateWithSchedule = template as typeof template & { scheduled_days?: unknown };
      const scheduledDays = Array.isArray(templateWithSchedule.scheduled_days)
        ? templateWithSchedule.scheduled_days
        : [];
      return scheduledDays.includes(today);
    });

    if (todaysWorkout) {
      return {
        name: todaysWorkout.name,
        duration_minutes: todaysWorkout.estimated_duration,
        target_muscles: ["Full Body"], // Default since we don't have this field
        difficulty: todaysWorkout.difficulty
      };
    }

    // Fallback to first template or default
    return templates[0] ? {
      name: templates[0].name,
      duration_minutes: templates[0].estimated_duration,
      target_muscles: ["Full Body"],
      difficulty: templates[0].difficulty
    } : {
      name: "Push Day - Chest & Triceps",
      duration_minutes: 42,
      target_muscles: ["Chest", "Triceps", "Shoulders"],
      difficulty: "Intermediate"
    };
  };

  const nextWorkout = getNextWorkout();

  // Show skeleton while loading (but not if onboarding just completed)
  if (profileLoading && !onboardingJustCompleted) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-md mx-auto px-4 py-4 pb-24 sm:px-6 sm:py-6 sm:pb-28">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-foreground">{getGreeting()}, {firstName}! 👋</h1>
              <p className="text-sm sm:text-base text-muted-foreground">Ready to crush your fitness goals?</p>
            </div>
            <div className="w-10 h-10 sm:w-12 sm:h-12 gradient-primary rounded-full flex items-center justify-center shadow-primary">
              <span className="text-base sm:text-lg font-bold text-primary-foreground">
                {firstName ? firstName[0].toUpperCase() : 'U'}
              </span>
            </div>
          </div>
        </div>

        {/* Progress Rings Section */}
        <div className="mb-6 sm:mb-8">
          <h2 className="text-base sm:text-lg font-semibold text-foreground mb-3 sm:mb-4">Today's Progress</h2>
          <div className="grid grid-cols-2 gap-4 sm:gap-6">
            <div className="flex flex-col items-center">
              <ProgressRing
                progress={(todayProgress.calories.current / todayProgress.calories.target) * 100}
                size={80}
                color="hsl(var(--energy))"
              >
                <div className="text-center">
                  <div className="text-base sm:text-lg font-bold text-foreground">
                    {Math.round((todayProgress.calories.current / todayProgress.calories.target) * 100)}%
                  </div>
                  <div className="text-xs text-muted-foreground">Calories</div>
                </div>
              </ProgressRing>
              <div className="mt-2 text-center">
                <div className="text-xs sm:text-sm font-medium text-foreground">
                  {todayProgress.calories.current} / {todayProgress.calories.target}
                </div>
                <div className="text-xs text-muted-foreground">kcal</div>
                <ManualCalorieDialog 
                  currentCalories={todayProgress.calories.current} 
                  onUpdateCalories={() => {
                    // Refresh calories when page comes into focus
                    const fetchCalories = async () => {
                      if (!user) return;
                      
                      const today = new Date().toISOString().split('T')[0];
                      try {
                        const { data, error } = await supabase
                          .from('food_logs')
                          .select('calories')
                          .eq('user_id', user.id)
                          .gte('logged_at', `${today}T00:00:00`)
                          .lt('logged_at', `${today}T23:59:59`);

                        if (error) throw error;
                        
                        const totalCalories = data?.reduce((total, food) => total + (food.calories || 0), 0) || 0;
                        setActualCalories(totalCalories);
                      } catch (error) {
                        console.error('Error fetching calories:', error);
                      }
                    };
                    fetchCalories();
                  }} 
                />
              </div>
            </div>

            <div className="flex flex-col items-center">
              <ProgressRing
                progress={(todayProgress.water.current / todayProgress.water.target) * 100}
                size={80}
                color="hsl(var(--hydration))"
              >
                <div className="text-center">
                  <div className="text-base sm:text-lg font-bold text-foreground">
                    {Math.round((todayProgress.water.current / todayProgress.water.target) * 100)}%
                  </div>
                  <div className="text-xs text-muted-foreground">Water</div>
                </div>
              </ProgressRing>
              <div className="mt-2 text-center">
                <div className="text-xs sm:text-sm font-medium text-foreground">
                  {todayProgress.water.current} / {todayProgress.water.target}
                </div>
                <div className="text-xs text-muted-foreground">glasses</div>
                <ManualWaterDialog 
                  currentWaterMl={dailyData?.water_intake_ml || 0}
                  onLogWater={async (amount) => {
                    if (user) {
                      try {
                        const { error } = await supabase
                          .from('water_logs')
                          .insert({
                            user_id: user.id,
                            amount_ml: amount,
                            date: new Date().toISOString().split('T')[0]
                          });

                        if (!error) {
                          window.location.reload(); // Refresh to update data
                        }
                      } catch (error) {
                        console.error('Error logging water:', error);
                      }
                    }
                  }} 
                />
              </div>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="mb-6 sm:mb-8">
          <h2 className="text-base sm:text-lg font-semibold text-foreground mb-3 sm:mb-4">Quick Stats</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="space-y-2">
              <StatsCard
                title="Steps Today"
                value={todayProgress.steps.current.toLocaleString()}
                icon={Target}
                gradient="gradient-wellness"
                trend={{ value: 12, isPositive: true }}
              />
              <ManualStepsDialog 
                currentSteps={todayProgress.steps.current} 
                onUpdateSteps={(steps) => updateSteps(steps)} 
              />
            </div>
            <div className="space-y-2">
              <StatsCard
                title="Meditation"
                value={todayProgress.meditation.current}
                unit="min"
                icon={Brain}
                gradient="gradient-hydration"
                trend={{ value: 5, isPositive: true }}
              />
              <ManualMeditationDialog
                currentMinutes={todayProgress.meditation.current}
                onUpdateMeditation={(minutes) => updateMeditation(minutes)}
              />
            </div>
            <StatsCard
              title="Workout Streak"
              value={dailyData?.workout_streak?.toString() || "0"}
              unit="days"
              icon={Flame}
              gradient="gradient-strength"
              trend={{ value: dailyData?.workout_streak || 0, isPositive: true }}
            />
            <StatsCard
              title="Weekly Goal"
              value={Math.round((actualCalories / 2200) * 100).toString()}
              unit="%"
              icon={Award}
              gradient="gradient-energy"
              trend={{ value: 15, isPositive: true }}
            />
          </div>
        </div>

        {/* Streak Section */}
        <div className="mb-6 sm:mb-8 space-y-4">
          <TodayStreak 
            currentStreak={dailyData?.workout_streak || 0} 
            isActiveToday={dailyData?.workout_completed || false} 
          />
          <StreakProtection />
        </div>

        {/* Saved Programs - Quick Start */}
        {workoutPlans.length > 0 && (
          <div className="mb-6 sm:mb-8">
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <h2 className="text-base sm:text-lg font-semibold text-foreground">Your Programs</h2>
              <Button variant="ghost" size="sm" onClick={() => navigate('/workouts')}>
                View All <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
            <div className="space-y-2">
              {workoutPlans.slice(0, 3).map((plan) => (
                <Card 
                  key={plan.id} 
                  className="cursor-pointer hover:bg-accent/5 transition-colors"
                    onClick={() => {
                      // Get first workout from first week
                      const firstWeek = plan.weekly_plans?.[0];
                      const firstWorkout = firstWeek?.workouts?.[0];
                      console.log('Starting workout from home:', { plan, firstWeek, firstWorkout });
                      
                      if (firstWorkout && firstWorkout.exercises?.length > 0) {
                        localStorage.setItem('currentWorkout', JSON.stringify({
                          name: `${plan.name} - ${firstWorkout.workout_name || firstWorkout.day}`,
                          exercises_data: firstWorkout.exercises,
                          duration_minutes: firstWorkout.duration || 30,
                        }));
                        navigate('/workout-session');
                      } else {
                        toast({ title: "No exercises found", description: "Open the program to select a workout" });
                        navigate('/workouts');
                      }
                  }}
                >
                  <CardContent className="p-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <FolderOpen className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">{plan.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {plan.weeks} weeks • {formatLabel(plan.difficulty)}
                        </p>
                      </div>
                    </div>
                    <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                      <Play className="h-4 w-4" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Next Workout */}
        <div className="mb-6 sm:mb-8">
          <h2 className="text-base sm:text-lg font-semibold text-foreground mb-3 sm:mb-4">Up Next</h2>
          <NextWorkout
            workoutName={nextWorkout.name}
            estimatedTime={nextWorkout.duration_minutes}
            targetMuscles={nextWorkout.target_muscles}
            difficulty={nextWorkout.difficulty as "Intermediate" | "Beginner" | "Advanced"}
            onStart={() => navigate('/workouts')}
          />
        </div>

        {/* AI Recovery Coach */}
        <div className="mb-6 sm:mb-8">
          <RecoveryCoach />
        </div>

        {/* AI Weekly Coach */}
        <div className="mb-6 sm:mb-8">
          <WeeklyCoachInsights />
        </div>

        {/* Weekly Insights */}
        <div className="mb-6 sm:mb-8">
          <WeeklyInsights />
        </div>

        {/* Quick Actions */}
        <div className="mb-6 sm:mb-8">
          <h2 className="text-base sm:text-lg font-semibold text-foreground mb-3 sm:mb-4">Quick Actions</h2>
          <QuickActions />
        </div>

        {/* AI Features */}
        <div className="mb-6 sm:mb-8 space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <Button 
              variant="outline" 
              className="h-16 sm:h-20 flex flex-col items-center justify-center space-y-1 sm:space-y-2"
              onClick={() => setShowAdvancedAI(true)}
            >
              <Zap className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
              <span className="text-xs sm:text-sm">Smart Coach</span>
            </Button>
            <Button 
              variant="outline" 
              className="h-16 sm:h-20 flex flex-col items-center justify-center space-y-1 sm:space-y-2"
              onClick={() => setShowContentLibrary(true)}
            >
              <Heart className="h-5 w-5 sm:h-6 sm:w-6 text-accent" />
              <span className="text-xs sm:text-sm">Library</span>
            </Button>
          </div>
        </div>
      </div>
      
      <Navigation />
      <AIChatbot />
      <UserFeedback />
      
      {/* Onboarding Flow */}
      {showOnboarding && (
        <OnboardingFlow 
          onComplete={() => {
            setOnboardingJustCompleted(true);
            setShowOnboarding(false);
            track('onboarding_completed', {});
            // Show feature tour after onboarding if not completed
            if (!localStorage.getItem('feature_tour_completed')) {
              setTimeout(() => setShowFeatureTour(true), 500);
            }
          }} 
        />
      )}
      
      {/* Feature Tour */}
      {showFeatureTour && (
        <FeatureTour 
          onComplete={() => {
            setShowFeatureTour(false);
            track('feature_tour_completed', {});
          }} 
        />
      )}
      
      {/* Advanced AI Features Modal */}
      {showAdvancedAI && (
        <div 
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-3 sm:p-4"
          onClick={() => setShowAdvancedAI(false)}
        >
          <div 
            className="bg-background rounded-lg w-full max-w-sm sm:max-w-lg max-h-[85vh] sm:max-h-[80vh] overflow-y-auto animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <AdvancedAIFeatures />
            <div className="p-3 sm:p-4">
              <Button onClick={() => setShowAdvancedAI(false)} className="w-full">Close</Button>
            </div>
          </div>
        </div>
      )}
      
      {/* Content Library Modal */}
      {showContentLibrary && (
        <div 
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-3 sm:p-4"
          onClick={() => setShowContentLibrary(false)}
        >
          <div 
            className="bg-background rounded-lg w-full max-w-sm sm:max-w-lg max-h-[85vh] sm:max-h-[80vh] overflow-y-auto animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <ContentLibrary />
            <div className="p-3 sm:p-4">
              <Button onClick={() => setShowContentLibrary(false)} className="w-full">Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Index;
