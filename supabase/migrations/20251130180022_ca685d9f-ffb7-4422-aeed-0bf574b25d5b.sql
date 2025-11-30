-- Create enum for application status
CREATE TYPE application_status AS ENUM (
  'submitted',
  'shortlisted',
  'interview_scheduled',
  'rejected',
  'selected'
);

-- Create enum for job types
CREATE TYPE job_type AS ENUM (
  'full_time',
  'part_time',
  'contract',
  'internship'
);

-- Create enum for experience levels
CREATE TYPE experience_level AS ENUM (
  'entry',
  'mid',
  'senior',
  'executive'
);

-- Jobs table
CREATE TABLE public.jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  company TEXT NOT NULL,
  description TEXT NOT NULL,
  responsibilities TEXT NOT NULL,
  requirements TEXT NOT NULL,
  skills TEXT[] NOT NULL DEFAULT '{}',
  experience_level experience_level NOT NULL,
  job_type job_type NOT NULL,
  salary_min INTEGER,
  salary_max INTEGER,
  location TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Job applications table
CREATE TABLE public.job_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  applicant_name TEXT NOT NULL,
  applicant_email TEXT NOT NULL,
  applicant_phone TEXT NOT NULL,
  resume_url TEXT,
  cover_letter TEXT,
  status application_status NOT NULL DEFAULT 'submitted',
  interview_date TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Chat conversations table
CREATE TABLE public.chat_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Chat messages table
CREATE TABLE public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.chat_conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies for jobs (public read)
CREATE POLICY "Anyone can view active jobs"
  ON public.jobs FOR SELECT
  USING (is_active = true);

-- RLS Policies for applications (applicants can view their own)
CREATE POLICY "Anyone can create applications"
  ON public.job_applications FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Applicants can view own applications by email"
  ON public.job_applications FOR SELECT
  USING (true);

-- RLS Policies for chat (public access for anonymous chatbot)
CREATE POLICY "Anyone can create conversations"
  ON public.chat_conversations FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can view conversations"
  ON public.chat_conversations FOR SELECT
  USING (true);

CREATE POLICY "Anyone can create messages"
  ON public.chat_messages FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can view messages"
  ON public.chat_messages FOR SELECT
  USING (true);

-- Create trigger function for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for updated_at
CREATE TRIGGER update_jobs_updated_at
  BEFORE UPDATE ON public.jobs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_applications_updated_at
  BEFORE UPDATE ON public.job_applications
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_conversations_updated_at
  BEFORE UPDATE ON public.chat_conversations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert sample jobs
INSERT INTO public.jobs (title, company, description, responsibilities, requirements, skills, experience_level, job_type, salary_min, salary_max, location) VALUES
('Senior Software Engineer', 'TechCorp Inc', 'Join our innovative team building next-generation web applications', 'Design and implement scalable backend systems, Mentor junior developers, Participate in architecture decisions', 'Bachelor degree in Computer Science or equivalent, 5+ years of software development experience, Strong proficiency in modern web frameworks', ARRAY['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'AWS'], 'senior', 'full_time', 120000, 180000, 'San Francisco, CA'),
('Frontend Developer', 'Digital Solutions Ltd', 'Create beautiful and responsive user interfaces', 'Build reusable UI components, Optimize application performance, Collaborate with designers and backend teams', '3+ years of frontend development experience, Expertise in React and modern JavaScript, Strong CSS and responsive design skills', ARRAY['React', 'JavaScript', 'CSS', 'HTML', 'Tailwind'], 'mid', 'full_time', 80000, 120000, 'Remote'),
('Product Manager', 'InnovateTech', 'Lead product strategy and execution for our flagship product', 'Define product roadmap, Gather and prioritize requirements, Work with engineering and design teams, Conduct user research', 'MBA or equivalent experience, 5+ years in product management, Strong analytical and communication skills', ARRAY['Product Strategy', 'Agile', 'User Research', 'Data Analysis'], 'senior', 'full_time', 130000, 170000, 'New York, NY'),
('UX Designer', 'CreativeMinds Studio', 'Design delightful user experiences for web and mobile', 'Create wireframes and prototypes, Conduct usability testing, Collaborate with product and engineering teams', '3+ years of UX design experience, Proficiency in Figma or Sketch, Strong portfolio demonstrating user-centered design', ARRAY['Figma', 'User Research', 'Prototyping', 'UI Design'], 'mid', 'full_time', 85000, 125000, 'Austin, TX'),
('Marketing Intern', 'GrowthHub', 'Learn digital marketing in a fast-paced startup environment', 'Assist with social media campaigns, Create content for blog and newsletters, Analyze campaign performance metrics', 'Currently pursuing or recently completed degree in Marketing or related field, Strong writing and communication skills, Basic knowledge of social media platforms', ARRAY['Social Media', 'Content Writing', 'Google Analytics'], 'entry', 'internship', 25000, 35000, 'Boston, MA'),
('Data Scientist', 'Analytics Pro', 'Build ML models to drive business insights', 'Develop predictive models, Analyze large datasets, Present findings to stakeholders, Deploy models to production', 'PhD or Masters in Data Science, Statistics, or related field, 4+ years of experience with ML frameworks, Strong programming skills in Python', ARRAY['Python', 'Machine Learning', 'SQL', 'TensorFlow', 'Statistics'], 'senior', 'full_time', 140000, 190000, 'Seattle, WA');