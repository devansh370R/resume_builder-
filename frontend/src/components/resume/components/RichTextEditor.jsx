import React, { useContext, useState } from 'react';
import { ResumeInfoContext } from '@/contexts/ResumeInfoContext';
import { Brain, LoaderCircle } from 'lucide-react';
import {
  BtnBold,
  BtnBulletList,
  BtnClearFormatting,
  BtnItalic,
  BtnLink,
  BtnNumberedList,
  BtnStrikeThrough,
  BtnStyles,
  BtnUnderline,
  Editor,
  EditorProvider,
  HtmlButton,
  Separator,
  Toolbar,
} from 'react-simple-wysiwyg';
import { AIChatSession } from '@/service/AIModal';
import { toast } from 'sonner';

const PROMPT =
  'position title: {positionTitle} , Depends on position title give me 5-7 bullet points for my experience in resume (Please do not add experience level and No JSON array), give me result in HTML tags.';

function RichTextEditor({ onRichTextEditorChange, index, defaultValue }) {
  const [value, setValue] = useState(defaultValue);
  const { resumeInfo, setResumeInfo } = useContext(ResumeInfoContext);
  const [loading, setLoading] = useState(false);

  async function GenerateSummeryFromAI() {
    if (!resumeInfo?.Experience?.[index]?.title) {
      toast('Please add Position Title');
      return;
    }
    setLoading(true);
    const prompt = PROMPT.replace('{positionTitle}', resumeInfo.Experience[index].title);
    try {
      const result = await AIChatSession.sendMessage(prompt);
      const resp = await result.response.text();
      setValue(resp.replace('[', '').replace(']', ''));
    } catch (error) {
      toast('Failed to generate summary');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          margin: '0.5rem 0',
          alignItems: 'center',
        }}
      >
        <label style={{ fontSize: '0.75rem' }}>Summary</label>
        <button
          type="button"
          onClick={GenerateSummeryFromAI}
          disabled={loading}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            border: '1px solid #007bff',
            background: 'transparent',
            color: '#007bff',
            padding: '0.25rem 0.5rem',
            borderRadius: '0.25rem',
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? (
            <LoaderCircle className="animate-spin" />
          ) : (
            <>
              <Brain size={16} />
              Generate from AI
            </>
          )}
        </button>
      </div>

      <EditorProvider>
        <Editor
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            onRichTextEditorChange(e);
          }}
        >
          <Toolbar>
            <BtnBold />
            <BtnItalic />
            <BtnUnderline />
            <BtnStrikeThrough />
            <Separator />
            <BtnNumberedList />
            <BtnBulletList />
            <Separator />
            <BtnLink />
          </Toolbar>
        </Editor>
      </EditorProvider>
    </div>
  );
}

export default RichTextEditor;
