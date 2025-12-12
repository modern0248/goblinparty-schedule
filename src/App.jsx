import React, { useState, useMemo, useEffect } from 'react';
import { Moon, Sun, Crown, Users, Edit3, Trash2, Plus, AlertCircle, CheckCircle, CheckSquare, MessageCircle, Calendar, Camera, ChevronLeft, ChevronRight, ClipboardList, Medal } from 'lucide-react';

// --- 기본 설정 ---
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];

const DEFAULT_MEMBERS = [
  { id: 1, name: '임진호', role: '안무가', completed: false },
  { id: 2, name: '지경민', role: '댄서', completed: false },
  { id: 3, name: '임성은', role: '댄서', completed: false },
  { id: 4, name: '안현민', role: '댄서', completed: false },
  { id: 5, name: '이경구', role: '댄서', completed: false },
  { id: 6, name: '이연주', role: '댄서', completed: false },
  { id: 7, name: '박소진', role: '댄서', completed: false },
  { id: 8, name: '김민주', role: '댄서', completed: false },
];

export default function App() {
  // --- State ---
  const [isDarkMode, setIsDarkMode] = useState(true);
  
  // 프로젝트 관리
  const [projects, setProjects] = useState([
    {
      id: 'project-1',
      name: '2025 신작 연습 스케줄',
      startDate: new Date().toISOString().split('T')[0],
      endDate: (() => {
        const date = new Date();
        date.setDate(date.getDate() + 6);
        return date.toISOString().split('T')[0];
      })(),
      members: DEFAULT_MEMBERS,
      schedules: {},
      confirmedSlots: [],
      dailyEvents: {},
      cellMemos: {} // { "dateKey-time": [ { id, author, text, color, timestamp }, ... ] }
    }
  ]);
  const [activeProjectId, setActiveProjectId] = useState('project-1');
  
  // 현재 활성 프로젝트
  const activeProject = projects.find(p => p.id === activeProjectId) || projects[0];
  
  const [currentUser, setCurrentUser] = useState(null);
  
  // viewMode: 'work'(작업), 'confirm'(확정/종합), 'final'(최종캡처)
  const [viewMode, setViewMode] = useState('work');
  const [timeStep, setTimeStep] = useState(60); // 60 or 30
  
  // 날짜 표시 모드: 'weekly'(주별) | 'custom'(개별 선택)
  const [dateMode, setDateMode] = useState('weekly');
  
  // 페이지네이션 (2주씩 표시)
  const [currentPage, setCurrentPage] = useState(0);
  const DAYS_PER_PAGE = 14; // 최대 2주
  
  // 메모 모달 (다중 댓글 시스템)
  const [memoModal, setMemoModal] = useState({ open: false, day: '', time: '', dateKey: '', memoList: [] });

  // 프로젝트별 데이터 접근 헬퍼
  const members = activeProject.members;
  const schedules = activeProject.schedules;
  const confirmedSlots = activeProject.confirmedSlots;
  const dailyEvents = activeProject.dailyEvents;
  const cellMemos = activeProject.cellMemos;
  const startDate = activeProject.startDate;
  const endDate = activeProject.endDate;

  // --- 날짜 계산 로직 (수정: 고유 키 추가) ---
  const allDateRange = useMemo(() => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const days = [];
    const current = new Date(start);
    
    if (dateMode === 'weekly') {
      // 주별 모드: 시작일부터 7일씩
      while (current <= end) {
        const dateStr = current.toISOString().split('T')[0]; // YYYY-MM-DD 형식
        days.push({
          date: new Date(current),
          dateKey: dateStr, // 고유 키 (날짜 기반)
          dayName: ['일', '월', '화', '수', '목', '금', '토'][current.getDay()],
          label: `${current.getMonth() + 1}.${current.getDate()}`
        });
        current.setDate(current.getDate() + 1);
      }
    } else {
      // 개별 선택 모드: 전체 기간
      while (current <= end) {
        const dateStr = current.toISOString().split('T')[0];
        days.push({
          date: new Date(current),
          dateKey: dateStr, // 고유 키
          dayName: ['일', '월', '화', '수', '목', '금', '토'][current.getDay()],
          label: `${current.getMonth() + 1}.${current.getDate()}`
        });
        current.setDate(current.getDate() + 1);
      }
    }
    
    return days;
  }, [startDate, endDate, dateMode]);

  // 페이지네이션 적용된 날짜 범위
  const dateRange = useMemo(() => {
    const startIdx = currentPage * DAYS_PER_PAGE;
    const endIdx = startIdx + DAYS_PER_PAGE;
    return allDateRange.slice(startIdx, endIdx);
  }, [allDateRange, currentPage]);

  // 총 페이지 수
  const totalPages = Math.ceil(allDateRange.length / DAYS_PER_PAGE);

  // 페이지 변경 시 범위 체크
  useEffect(() => {
    if (currentPage >= totalPages && totalPages > 0) {
      setCurrentPage(totalPages - 1);
    }
  }, [totalPages, currentPage]);

  // --- 시간 슬롯 생성 (수정: 30분 단위 표시 오류 수정) ---
  const timeSlots = useMemo(() => {
    const slots = [];
    if (timeStep === 30) {
      // 30분 단위: 10:00, 10:30, 11:00, ... 21:30, 22:00
      for (let h = 10; h <= 22; h++) {
        slots.push(`${h}:00`);
        if (h < 22) slots.push(`${h}:30`);
      }
    } else {
      // 1시간 단위: 10:00, 11:00, ... 22:00
      for (let h = 10; h <= 22; h++) {
        slots.push(`${h}:00`);
      }
    }
    return slots;
  }, [timeStep]);

  // --- 핸들러들 ---

  // 프로젝트 추가
  const handleAddProject = () => {
    const name = prompt("새 프로젝트 이름을 입력하세요:");
    if (!name) return;
    
    const newProject = {
      id: `project-${Date.now()}`,
      name,
      startDate: new Date().toISOString().split('T')[0],
      endDate: (() => {
        const date = new Date();
        date.setDate(date.getDate() + 6);
        return date.toISOString().split('T')[0];
      })(),
      members: [...DEFAULT_MEMBERS],
      schedules: {},
      confirmedSlots: [],
      dailyEvents: {},
      cellMemos: {} // 다중 댓글 시스템
    };
    
    setProjects(prev => [...prev, newProject]);
    setActiveProjectId(newProject.id);
    setCurrentPage(0);
  };

  // 프로젝트 삭제
  const handleDeleteProject = (projectId) => {
    if (projects.length === 1) {
      alert("마지막 프로젝트는 삭제할 수 없습니다.");
      return;
    }
    
    if (!window.confirm("정말 이 프로젝트를 삭제하시겠습니까?")) return;
    
    const newProjects = projects.filter(p => p.id !== projectId);
    setProjects(newProjects);
    
    if (activeProjectId === projectId) {
      setActiveProjectId(newProjects[0].id);
    }
  };

  // 프로젝트 데이터 업데이트 헬퍼
  const updateProject = (updates) => {
    setProjects(prev => prev.map(p => 
      p.id === activeProjectId ? { ...p, ...updates } : p
    ));
  };

  // 멤버 작성 완료 토글
  const toggleMemberCompleted = () => {
    if (!currentUser) return;
    
    const newMembers = members.map(m => 
      m.id === currentUser.id 
        ? { ...m, completed: !m.completed }
        : m
    );
    
    updateProject({ members: newMembers });
  };

  // 스케줄 요약 데이터 생성 (연속 시간 그룹화)
  const scheduleSummary = useMemo(() => {
    if (viewMode !== 'final' || confirmedSlots.length === 0) return [];
    
    // 1. 정렬
    const sorted = [...confirmedSlots].sort((a, b) => a.localeCompare(b));
    
    // 2. 날짜별로 그룹화
    const byDate = {};
    sorted.forEach(slotKey => {
      const parts = slotKey.split('-');
      const dateKey = `${parts[0]}-${parts[1]}-${parts[2]}`;
      const timeKey = parts.slice(3).join('-');
      
      if (!byDate[dateKey]) byDate[dateKey] = [];
      byDate[dateKey].push(timeKey);
    });
    
    // 3. 각 날짜별로 연속 시간 블록 생성
    const blocks = [];
    Object.keys(byDate).sort().forEach(dateKey => {
      const times = byDate[dateKey].sort();
      
      // 연속 시간 찾기
      let blockStart = times[0];
      let blockEnd = times[0];
      
      for (let i = 1; i < times.length; i++) {
        const prevTime = times[i - 1];
        const currTime = times[i];
        
        // 연속인지 확인 (30분 단위)
        const prevMinutes = parseInt(prevTime.split(':')[0]) * 60 + (prevTime.includes(':30') ? 30 : 0);
        const currMinutes = parseInt(currTime.split(':')[0]) * 60 + (currTime.includes(':30') ? 30 : 0);
        
        if (currMinutes - prevMinutes === 30) {
          // 연속됨
          blockEnd = currTime;
        } else {
          // 끊김: 이전 블록 저장
          blocks.push({ dateKey, startTime: blockStart, endTime: blockEnd });
          blockStart = currTime;
          blockEnd = currTime;
        }
      }
      
      // 마지막 블록 저장
      blocks.push({ dateKey, startTime: blockStart, endTime: blockEnd });
    });
    
    // 4. 각 블록의 참여자 교집합 계산
    return blocks.map(block => {
      const { dateKey, startTime, endTime } = block;
      
      // 해당 블록의 모든 시간 슬롯 생성
      const blockSlots = [];
      const startMinutes = parseInt(startTime.split(':')[0]) * 60 + (startTime.includes(':30') ? 30 : 0);
      const endMinutes = parseInt(endTime.split(':')[0]) * 60 + (endTime.includes(':30') ? 30 : 0);
      
      for (let m = startMinutes; m <= endMinutes; m += 30) {
        const h = Math.floor(m / 60);
        const min = m % 60;
        const timeStr = `${h}:${min === 0 ? '00' : '30'}`;
        blockSlots.push(`${dateKey}-${timeStr}`);
      }
      
      // 모든 시간에 참여 가능한 멤버 (교집합)
      const availableMembers = members.filter(member => {
        const memberSchedule = schedules[member.name] || [];
        return blockSlots.every(slot => memberSchedule.includes(slot));
      });
      
      // 날짜 정보
      const dateObj = new Date(dateKey);
      const displayDate = `${dateObj.getMonth() + 1}.${dateObj.getDate()}`;
      const dayName = ['일', '월', '화', '수', '목', '금', '토'][dateObj.getDay()];
      
      // 시간 계산
      const duration = (endMinutes - startMinutes) / 60 + 0.5; // 30분 = 0.5시간
      
      return {
        dateKey,
        displayDate,
        dayName,
        startTime,
        endTime,
        duration,
        availableMembers
      };
    });
  }, [viewMode, confirmedSlots, members, schedules]);

  // 1. 셀 클릭 (재작성: 변수 중복 제거 + 주별/개별 모드 완벽 구현)
  const handleCellClick = (dateKey, time) => {
    if (viewMode === 'final') return;

    // === 확정 모드 ===
    if (viewMode === 'confirm') {
      // 1시간 뷰에서는 00분과 30분 슬롯을 모두 처리
      const confirmSlots = [];
      if (timeStep === 60 && time.endsWith(':00')) {
        const hour = time.split(':')[0];
        confirmSlots.push(`${dateKey}-${hour}:00`);
        confirmSlots.push(`${dateKey}-${hour}:30`);
      } else {
        confirmSlots.push(`${dateKey}-${time}`);
      }

      let newConfirmed = [...confirmedSlots];
      const allSelected = confirmSlots.every(slot => confirmedSlots.includes(slot));
      
      if (allSelected) {
        // 모두 해제
        newConfirmed = newConfirmed.filter(slot => !confirmSlots.includes(slot));
      } else {
        // 모두 추가
        confirmSlots.forEach(slot => {
          if (!newConfirmed.includes(slot)) {
            newConfirmed.push(slot);
          }
        });
      }
      
      updateProject({ confirmedSlots: newConfirmed });
      return;
    }

    // === 작업 모드 ===
    if (!currentUser) {
      alert("멤버를 먼저 선택해주세요!");
      return;
    }

    const userSchedule = schedules[currentUser.name] || [];
    const targetSlots = []; // 토글할 슬롯 목록

    // 주별(weekly) 모드: 같은 요일의 모든 날짜에 적용
    if (dateMode === 'weekly') {
      // 클릭한 날짜의 요일 파악
      const clickedDate = allDateRange.find(d => d.dateKey === dateKey);
      if (!clickedDate) return;
      
      const targetDayName = clickedDate.dayName; // 예: '월', '화', '수'...
      
      // 전체 기간에서 같은 요일인 모든 날짜 찾기
      const sameDayDates = allDateRange.filter(d => d.dayName === targetDayName);
      
      // 각 날짜에 대해 시간 슬롯 생성
      sameDayDates.forEach(dayInfo => {
        if (timeStep === 60 && time.endsWith(':00')) {
          // 1시간 뷰: 00분과 30분 모두 추가
          const hour = time.split(':')[0];
          targetSlots.push(`${dayInfo.dateKey}-${hour}:00`);
          targetSlots.push(`${dayInfo.dateKey}-${hour}:30`);
        } else {
          // 30분 뷰 또는 30분 슬롯
          targetSlots.push(`${dayInfo.dateKey}-${time}`);
        }
      });
    } 
    // 개별(custom) 모드: 클릭한 날짜만 적용
    else {
      if (timeStep === 60 && time.endsWith(':00')) {
        const hour = time.split(':')[0];
        targetSlots.push(`${dateKey}-${hour}:00`);
        targetSlots.push(`${dateKey}-${hour}:30`);
      } else {
        targetSlots.push(`${dateKey}-${time}`);
      }
    }

    // 모든 슬롯이 선택되어 있는지 확인
    const allSelected = targetSlots.every(slot => userSchedule.includes(slot));
    
    let newUserSchedule = [...userSchedule];
    if (allSelected) {
      // 모두 해제
      newUserSchedule = newUserSchedule.filter(slot => !targetSlots.includes(slot));
    } else {
      // 모두 추가
      targetSlots.forEach(slot => {
        if (!newUserSchedule.includes(slot)) {
          newUserSchedule.push(slot);
        }
      });
    }
    
    updateProject({ 
      schedules: { ...schedules, [currentUser.name]: newUserSchedule } 
    });
  };

  // 2. 셀 더블 클릭 (메모 모달 열기) - 다중 댓글 시스템
  const handleCellDbClick = (dateKey, time) => {
    const slotKey = `${dateKey}-${time}`;
    const memoList = cellMemos[slotKey] || []; // 배열로 가져오기
    
    // 날짜 표시 형식 개선
    const dateObj = new Date(dateKey);
    const displayDate = `${dateObj.getMonth() + 1}월 ${dateObj.getDate()}일`;
    const dayName = ['일', '월', '화', '수', '목', '금', '토'][dateObj.getDay()];
    
    setMemoModal({
      open: true,
      day: `${displayDate} (${dayName})`,
      time,
      dateKey,
      memoList: Array.isArray(memoList) ? memoList : [] // 배열 보장
    });
  };

  // 3. 메모 추가 - 배열에 새 댓글 추가
  const handleAddMemo = (text, color) => {
    if (!currentUser) {
      alert("멤버를 먼저 선택해주세요!");
      return;
    }
    
    if (!text.trim()) {
      alert("메모 내용을 입력해주세요!");
      return;
    }
    
    const slotKey = `${memoModal.dateKey}-${memoModal.time}`;
    const newMemos = { ...cellMemos };
    
    // 기존 메모 배열 가져오기 (없으면 빈 배열)
    const existingMemos = Array.isArray(newMemos[slotKey]) ? newMemos[slotKey] : [];
    
    // 새 메모 객체 생성
    const newMemo = {
      id: Date.now(), // 고유 ID
      text: text.trim(),
      color,
      author: currentUser.name,
      timestamp: new Date().toISOString()
    };
    
    // 배열에 추가
    newMemos[slotKey] = [...existingMemos, newMemo];
    
    updateProject({ cellMemos: newMemos });
    
    // 모달 업데이트 (닫지 않고 리스트만 갱신)
    setMemoModal(prev => ({
      ...prev,
      memoList: newMemos[slotKey]
    }));
  };

  // 4. 개별 메모 삭제 - 특정 댓글만 배열에서 제거
  const handleDeleteMemo = (memoId) => {
    const slotKey = `${memoModal.dateKey}-${memoModal.time}`;
    const newMemos = { ...cellMemos };
    
    // 해당 슬롯의 메모 배열에서 특정 ID 제거
    const existingMemos = Array.isArray(newMemos[slotKey]) ? newMemos[slotKey] : [];
    const filteredMemos = existingMemos.filter(m => m.id !== memoId);
    
    if (filteredMemos.length === 0) {
      // 메모가 하나도 없으면 키 자체 삭제
      delete newMemos[slotKey];
    } else {
      newMemos[slotKey] = filteredMemos;
    }
    
    updateProject({ cellMemos: newMemos });
    
    // 모달 업데이트
    setMemoModal(prev => ({
      ...prev,
      memoList: filteredMemos
    }));
  };

  // 5. 전체 메모 삭제
  const handleDeleteAllMemos = () => {
    if (!window.confirm('이 시간의 모든 메모를 삭제하시겠습니까?')) return;
    
    const slotKey = `${memoModal.dateKey}-${memoModal.time}`;
    const newMemos = { ...cellMemos };
    delete newMemos[slotKey];
    
    updateProject({ cellMemos: newMemos });
    setMemoModal({ open: false, day: '', time: '', dateKey: '', memoList: [] });
  };

  // 6. 요일 전체 선택 - 수정 (주별/개별 모드 로직 추가)
  const handleToggleDay = (dateKey) => {
    if (viewMode !== 'work' || !currentUser) return;
    
    const userSchedule = schedules[currentUser.name] || [];
    let allSlots = [];

    // 주별(weekly) 모드: 같은 요일의 모든 날짜에 적용
    if (dateMode === 'weekly') {
      // 클릭한 날짜의 요일 파악
      const clickedDate = allDateRange.find(d => d.dateKey === dateKey);
      if (!clickedDate) return;
      
      const targetDayName = clickedDate.dayName; // 예: '월', '화', '수'...
      
      // 전체 기간에서 같은 요일인 모든 날짜 찾기
      const sameDayDates = allDateRange.filter(d => d.dayName === targetDayName);
      
      // 각 날짜의 모든 시간 슬롯 생성
      sameDayDates.forEach(dayInfo => {
        for (let h = 10; h <= 22; h++) {
          allSlots.push(`${dayInfo.dateKey}-${h}:00`);
          if (h < 22) allSlots.push(`${dayInfo.dateKey}-${h}:30`);
        }
      });
    } 
    // 개별(custom) 모드: 해당 날짜만
    else {
      for (let h = 10; h <= 22; h++) {
        allSlots.push(`${dateKey}-${h}:00`);
        if (h < 22) allSlots.push(`${dateKey}-${h}:30`);
      }
    }
    
    // 모든 슬롯이 선택되어 있는지 확인
    const isAllSelected = allSlots.every(slot => userSchedule.includes(slot));
    
    let newUserSchedule;
    if (isAllSelected) {
      // 모두 해제
      if (dateMode === 'weekly') {
        // 주별 모드: 같은 요일의 모든 슬롯 제거
        const clickedDate = allDateRange.find(d => d.dateKey === dateKey);
        const targetDayName = clickedDate.dayName;
        const sameDayDates = allDateRange.filter(d => d.dayName === targetDayName);
        const dateKeysToRemove = sameDayDates.map(d => d.dateKey);
        
        newUserSchedule = userSchedule.filter(slot => {
          const slotDateKey = slot.split('-').slice(0, 3).join('-'); // YYYY-MM-DD 추출
          return !dateKeysToRemove.includes(slotDateKey);
        });
      } else {
        // 개별 모드: 해당 날짜만 제거
        newUserSchedule = userSchedule.filter(slot => !slot.startsWith(`${dateKey}-`));
      }
    } else {
      // 모두 추가
      newUserSchedule = [...userSchedule, ...allSlots.filter(s => !userSchedule.includes(s))];
    }
    
    updateProject({ 
      schedules: { ...schedules, [currentUser.name]: newUserSchedule } 
    });
  };

  // 7. 데이터 계산 (안전성 강화 + 2등 계산 추가)
  const heatmapData = useMemo(() => {
    const counts = {};
    let maxCount = 0;
    let secondMaxCount = 0;
    
    // schedules가 객체인지 확인
    if (schedules && typeof schedules === 'object') {
      Object.values(schedules).forEach(list => {
        // list가 배열인지 확인
        if (Array.isArray(list)) {
          list.forEach(slot => {
            counts[slot] = (counts[slot] || 0) + 1;
            if (counts[slot] > maxCount) {
              secondMaxCount = maxCount; // 기존 1등이 2등으로
              maxCount = counts[slot];
            } else if (counts[slot] > secondMaxCount && counts[slot] < maxCount) {
              secondMaxCount = counts[slot];
            }
          });
        }
      });
    }
    
    return { counts, maxCount, secondMaxCount };
  }, [schedules]);


// --- 렌더링 함수 (수정 완료: 다중 댓글 + 10시 색상 버그 해결) ---
const renderCell = (dayInfo, time) => {
  const dateKey = dayInfo.dateKey;
  const slotKey = `${dateKey}-${time}`;
  const currentConfirmed = Array.isArray(confirmedSlots) ? confirmedSlots : [];
  const isConfirmed = currentConfirmed.includes(slotKey);
  
  // [1] 메모 데이터 안전하게 가져오기 (배열 처리)
  const rawMemo = cellMemos[slotKey];
  // 메모가 배열인지 확인하고 처리 (오류 방지)
  const memoList = Array.isArray(rawMemo) ? rawMemo : (rawMemo ? [rawMemo] : []);
  const hasMemos = memoList.length > 0;
  const memoCount = memoList.length;
  
  // 가장 최근 메모의 색상 가져오기
  const latestMemo = hasMemos ? memoList[memoList.length - 1] : null;
  const latestColor = latestMemo ? ({
    red: 'bg-red-500',
    blue: 'bg-blue-500',
    yellow: 'bg-yellow-500',
    green: 'bg-green-500'
  }[latestMemo.color] || 'bg-red-500') : '';

  // [2] 1시간/30분 뷰 및 10시(22:00) 색상 처리 로직
  const mySchedule = currentUser ? (schedules[currentUser.name] || []) : [];
  let hasHalfHourData = false; // 30분만 선택되었는지?
  let halfHourCount = 0;       // 선택된 슬롯 개수 (0, 1, 2)
  
  if (timeStep === 60 && time.endsWith(':00')) {
    const h = time.split(':')[0];
    const s00 = `${dateKey}-${h}:00`;
    const s30 = `${dateKey}-${h}:30`;
    const is22 = h === '22'; // 22시 확인
    
    // 작업 모드일 때 선택 상태 계산
    if (viewMode === 'work') {
      const has00 = mySchedule.includes(s00);
      // 22시는 30분 데이터가 없으므로 00분만 있어도 '꽉 찬' 것으로 인정
      const has30 = !is22 && mySchedule.includes(s30);
      
      if (has00 && has30) halfHourCount = 2; // 둘 다 있음
      else if (is22 && has00) halfHourCount = 2; // 22시는 00만 있어도 만점
      else if (has00 || has30) halfHourCount = 1; // 하나만 있음
    } 
    // 확정 모드일 때 빗금 처리 계산
    else if (viewMode === 'confirm') {
      const count00 = heatmapData.counts[s00] || 0;
      const count30 = is22 ? 0 : (heatmapData.counts[s30] || 0);
      
      // 22시가 아닌데, 둘 중 하나만 데이터가 있으면 빗금 표시
      if (!is22 && ((count00 > 0 && count30 === 0) || (count00 === 0 && count30 > 0))) {
        hasHalfHourData = true;
      }
    }
  }

  // --- 화면 그리기 (Return JSX) ---

  // A. 최종 뷰 (Final View)
  if (viewMode === 'final') {
    return (
      <div 
        className={`w-full h-full flex items-center justify-center font-bold text-sm 
          ${isConfirmed ? 'bg-red-500 text-white' : (isDarkMode ? 'bg-gray-900' : 'bg-white')}`}
      >
        {isConfirmed && '확정'}
        {hasMemos && <div className={`absolute top-1 right-1 w-2 h-2 rounded-full ${latestColor}`}/>}
      </div>
    );
  }

  // B. 확정 모드 (Confirm Mode)
  if (viewMode === 'confirm') {
    const count = heatmapData.counts[slotKey] || 0;
    // 안전하게 점(.) 찍어서 참조
    const isMax = heatmapData.maxCount > 0 && count === heatmapData.maxCount;
    
    let styleClass = isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200';

    // 확정된 경우
    if (isConfirmed) {
      return (
        <div 
          onClick={() => handleCellClick(dateKey, time)} 
          onDoubleClick={() => handleCellDbClick(dateKey, time)}
          className={`w-full ${timeStep===30?'h-8 text-[10px]':'h-12 text-sm'} border border-red-500 bg-red-500/90 text-white font-bold flex items-center justify-center cursor-pointer relative group`}
          title={hasMemos ? `확정됨\n메모 ${memoCount}개` : '확정됨 (클릭하여 해제)'}
        >
          확정
          {hasMemos && (
            <div className="absolute top-1 right-1 flex items-center gap-1 bg-black/70 px-1.5 py-0.5 rounded-full">
              <div className={`w-1.5 h-1.5 rounded-full ${latestColor}`}/>
              <span className="text-[10px] text-white">{memoCount}</span>
            </div>
          )}
        </div>
      );
    }
    
     // 인원수 표시 (히트맵) - 금/은메달 추가
     if (count > 0) {
       const opacity = Math.min((count / members.length) + 0.2, 1);
       const isSecondMax = heatmapData.secondMaxCount > 0 && count === heatmapData.secondMaxCount;
       
       return (
         <div 
           onClick={() => handleCellClick(dateKey, time)} 
           onDoubleClick={() => handleCellDbClick(dateKey, time)}
           className={`w-full ${timeStep===30?'h-8 text-[10px]':'h-12 text-sm'} border border-gray-600 flex items-center justify-center cursor-pointer relative font-bold transition-all group ${isDarkMode?'text-black':'text-white'}`}
           style={{ backgroundColor: isDarkMode ? `rgba(163, 230, 53, ${opacity})` : `rgba(79, 70, 229, ${opacity})` }}
         >
           {/* 1등: 금메달 */}
           {isMax && <Medal size={14} className="absolute -top-2 -right-2 text-yellow-400 drop-shadow-md bg-black rounded-full p-[2px]" fill="currentColor"/>}
           {/* 2등: 은메달 */}
           {!isMax && isSecondMax && <Medal size={14} className="absolute -top-2 -right-2 text-gray-400 drop-shadow-md bg-black rounded-full p-[2px]" fill="currentColor"/>}
           {count}
           {hasMemos && (
             <div className="absolute top-1 right-1 flex items-center gap-1 bg-black/70 px-1.5 py-0.5 rounded-full">
               <div className={`w-1.5 h-1.5 rounded-full ${latestColor}`}/>
               <span className="text-[10px] text-white">{memoCount}</span>
             </div>
           )}
         </div>
       );
     }
    // 빈 칸
    return (
      <div 
        onClick={() => handleCellClick(dateKey, time)} 
        onDoubleClick={() => handleCellDbClick(dateKey, time)} 
        className={`w-full ${timeStep===30?'h-8':'h-12'} border hover:bg-gray-500/10 ${styleClass} cursor-pointer relative group`}
      >
        {hasMemos && (
          <div className="absolute top-1 right-1 flex items-center gap-1">
            <MessageCircle size={10} className="text-gray-400"/>
            <span className="text-[10px] text-gray-400">{memoCount}</span>
          </div>
        )}
      </div>
    );
  }

  // C. 작업 모드 (Work Mode)
  const isSelected = mySchedule.includes(slotKey);
  
  // 이미 확정된 칸
  if (isConfirmed) {
      return (
          <div 
            onDoubleClick={() => handleCellDbClick(dateKey, time)}
            className={`w-full ${timeStep===30?'h-8':'h-12'} border border-red-900/30 bg-red-900/10 flex items-center justify-center text-[10px] text-red-500 cursor-not-allowed relative`}
          >
            확정됨
            {hasMemos && (
              <div className="absolute top-1 right-1 flex items-center gap-1 bg-black/70 px-1.5 py-0.5 rounded-full">
                <div className={`w-1.5 h-1.5 rounded-full ${latestColor}`}/>
                <span className="text-[10px] text-white">{memoCount}</span>
              </div>
            )}
          </div>
      );
  }

  // 색상 결정 로직
  let cellColor = isDarkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200';
  let cellPattern = ''; // 빗금 패턴용
  
  // 30분 뷰일 때
  if (timeStep === 30) {
    if (isSelected) {
      cellColor = isDarkMode ? 'bg-orange-400 border-orange-500' : 'bg-orange-500 border-orange-600';
    }
  } 
  // 1시간 뷰일 때
  else {
    if (halfHourCount === 2) {
      // 완전 선택 (00분 + 30분, 혹은 22:00)
      cellColor = isDarkMode ? 'bg-lime-400 border-lime-500' : 'bg-indigo-600 border-indigo-700';
    } else if (hasHalfHourData || halfHourCount === 1) {
      // 절반 선택 (00분만 혹은 30분만) -> 핑크/보라색
      cellColor = isDarkMode ? 'bg-pink-400 border-pink-500' : 'bg-purple-500 border-purple-600';
    }
  }

  return (
    <div 
      onDoubleClick={() => handleCellDbClick(dateKey, time)}
      onClick={() => handleCellClick(dateKey, time)}
      className={`w-full ${timeStep===30?'h-8':'h-12'} border cursor-pointer transition-colors relative ${cellColor}`}
      style={cellPattern ? { backgroundImage: cellPattern } : {}}
    >
      {hasMemos && (
        <div className="absolute top-1 right-1 flex items-center gap-1">
          <div className={`w-2 h-2 rounded-full ${latestColor}`}/>
          <span className={`text-[10px] px-1 rounded ${isSelected ? 'bg-black/70 text-white' : 'bg-white/80 text-black'}`}>
            {memoCount}
          </span>
        </div>
      )}
    </div>
  );
};

  return (
    <div className={`min-h-screen p-6 transition-colors duration-300 font-sans ${isDarkMode ? 'bg-black text-white' : 'bg-gray-50 text-gray-900'}`}>
      
      {/* 헤더 */}
      <header className="flex flex-col xl:flex-row justify-between items-start xl:items-center mb-8 gap-6 border-b border-gray-700 pb-6">
        <div className="flex items-center gap-4">
          <div className="h-20 w-20 overflow-hidden rounded-xl bg-gray-800 flex items-center justify-center border border-gray-700 shadow-lg">
             <img src="/logo.jpg" alt="Logo" className="h-full w-full object-cover" onError={(e) => { e.target.style.display='none'; e.target.nextSibling.style.display='block'; }} />
             <span className="hidden text-xs">Goblin</span>
          </div>
          <div>
            <h1 className={`text-2xl font-black tracking-tighter uppercase font-mono ${isDarkMode ? 'text-lime-400' : 'text-black'}`}>
              GOBLIN PARTY
            </h1>
            <div className="flex items-center gap-2">
              <select
                value={activeProjectId}
                onChange={(e) => {
                  setActiveProjectId(e.target.value);
                  setCurrentPage(0);
                  setCurrentUser(null);
                }}
                className="text-lg font-bold bg-gray-800 border border-gray-700 rounded px-3 py-1 text-white"
              >
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <button
                onClick={handleAddProject}
                className="p-2 rounded-lg bg-lime-400 text-black hover:bg-lime-500 transition"
                title="프로젝트 추가"
              >
                <Plus size={16}/>
              </button>
              {projects.length > 1 && (
                <button
                  onClick={() => handleDeleteProject(activeProjectId)}
                  className="p-2 rounded-lg bg-red-500 text-white hover:bg-red-600 transition"
                  title="프로젝트 삭제"
                >
                  <Trash2 size={16}/>
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 mt-1 text-xs opacity-70">
              <Calendar size={12}/>
              <input 
                type="date" 
                value={startDate}
                onChange={(e) => updateProject({ startDate: e.target.value })}
                className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-white"
              />
              <span>~</span>
              <input 
                type="date" 
                value={endDate}
                onChange={(e) => updateProject({ endDate: e.target.value })}
                className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-white"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 items-center">
          {/* 날짜 모드 선택 */}
          <div className="flex bg-gray-800 rounded-lg p-1 border border-gray-600">
            <button 
              onClick={() => { setDateMode('weekly'); setCurrentPage(0); }} 
              className={`px-3 py-1.5 rounded text-xs font-bold transition ${dateMode==='weekly' ? 'bg-gray-600 text-white' : 'text-gray-400'}`}
              title="주별로 표시"
            >
              주별
            </button>
            <button 
              onClick={() => { setDateMode('custom'); setCurrentPage(0); }} 
              className={`px-3 py-1.5 rounded text-xs font-bold transition ${dateMode==='custom' ? 'bg-gray-600 text-white' : 'text-gray-400'}`}
              title="개별 선택"
            >
              개별
            </button>
          </div>

          {/* 시간 간격 선택 */}
          <div className="flex bg-gray-800 rounded-lg p-1 border border-gray-600">
            <button onClick={() => setTimeStep(60)} className={`px-3 py-1.5 rounded text-xs font-bold transition ${timeStep===60 ? 'bg-gray-600 text-white' : 'text-gray-400'}`}>1H</button>
            <button onClick={() => setTimeStep(30)} className={`px-3 py-1.5 rounded text-xs font-bold transition ${timeStep===30 ? 'bg-gray-600 text-white' : 'text-gray-400'}`}>30m</button>
          </div>

          <button onClick={() => setViewMode('work')} className={`px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 transition ${viewMode === 'work' ? (isDarkMode ? 'bg-lime-400 text-black' : 'bg-indigo-600 text-white') : 'bg-gray-800 text-gray-400'}`}>
            <Edit3 size={18} /> 작성
          </button>
          <button onClick={() => setViewMode('confirm')} className={`px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 transition ${viewMode === 'confirm' ? 'bg-red-500 text-white' : 'bg-gray-800 text-gray-400'}`}>
            <Crown size={18} /> 확정
          </button>
          <button onClick={() => setViewMode('final')} className={`px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 transition ${viewMode === 'final' ? 'bg-blue-500 text-white' : 'bg-gray-800 text-gray-400'}`}>
            <ClipboardList size={18} /> 스케줄 확인
          </button>
          
          <div className="w-px h-8 bg-gray-700 mx-2"></div>
          <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-3 rounded-full bg-gray-800 border border-gray-600 hover:bg-gray-700 transition">
            {isDarkMode ? <Sun size={20} className="text-yellow-400"/> : <Moon size={20} className="text-indigo-400"/>}
          </button>
        </div>
      </header>

      {/* 메인 */}
      <main className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* 멤버 리스트 (최종 뷰에선 숨김) */}
         {viewMode !== 'final' && (
          <aside className={`p-6 rounded-3xl border h-fit ${isDarkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200 shadow-xl'}`}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="font-bold flex items-center gap-2 text-lg"><Users size={20} /> MEMBERS</h2>
              <div className="flex gap-2">
                {/* 작성 완료 토글 버튼 */}
                {viewMode === 'work' && currentUser && (
                  <button
                    onClick={toggleMemberCompleted}
                    className={`px-3 py-2 rounded-lg font-bold text-sm flex items-center gap-1 transition ${
                      currentUser.completed
                        ? 'bg-green-500 text-white shadow-lg'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                    title={currentUser.completed ? '작성 완료됨' : '작성 완료 표시'}
                  >
                    <CheckCircle size={14} />
                    {currentUser.completed ? '✅ 작성 완료' : '작성 완료'}
                  </button>
                )}
                <button 
                  onClick={() => { 
                    const name=prompt("멤버 이름:"); 
                    if(name) {
                      const newMembers = [...members, {id:Date.now(), name, role:'댄서', completed: false}];
                      updateProject({ members: newMembers });
                    }
                  }} 
                  className="p-2 rounded-lg bg-lime-400 text-black hover:bg-lime-500 transition font-bold"
                  title="멤버 추가"
                >
                  <Plus size={16}/>
                </button>
              </div>
            </div>
            <div className="space-y-2">
              {members.map(member => (
                <div key={member.id} onClick={() => { setViewMode('work'); setCurrentUser(member); }} 
                  className={`p-3 rounded-2xl cursor-pointer flex justify-between items-center border transition-all group
                  ${currentUser?.id === member.id && viewMode === 'work' 
                    ? (isDarkMode ? 'bg-lime-400 border-lime-400 text-black font-bold' : 'bg-indigo-600 border-indigo-600 text-white shadow-lg transform scale-105') 
                    : 'border-transparent hover:bg-gray-500/10'}`}>
                  <div className="flex items-center gap-2">
                    <div>
                      <div className={`text-sm font-semibold flex items-center gap-2 ${
                        member.completed && currentUser?.id !== member.id 
                          ? 'text-green-500' 
                          : (currentUser?.id !== member.id && !isDarkMode ? 'text-gray-900' : '')
                      }`}>
                        {member.name}
                        {member.completed && (
                          <span className="inline-flex items-center gap-1 bg-green-500 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">
                            <CheckCircle size={10} /> 완료
                          </span>
                        )}
                      </div>
                      <div className={`text-[10px] opacity-70 ${currentUser?.id !== member.id && !isDarkMode ? 'text-gray-700' : ''}`}>
                        {member.role}
                      </div>
                    </div>
                  </div>
                  <button 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      if(window.confirm(`'${member.name}' 멤버를 삭제하시겠습니까?`)) { 
                        const newMembers = members.filter(m=>m.id!==member.id);
                        updateProject({ members: newMembers });
                        if(currentUser?.id===member.id) setCurrentUser(null); 
                      }
                    }} 
                    className={`p-1.5 rounded hover:bg-red-500 hover:text-white transition ${currentUser?.id === member.id ? 'text-black/70' : 'text-gray-400'}`}
                    title="멤버 삭제"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
            <div className={`mt-6 text-xs p-4 rounded-xl ${isDarkMode ? 'bg-gray-800/20 opacity-50' : 'bg-gray-100 border border-gray-300'}`}>
              <p className={`font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>💡 Tip</p>
              <ul className={`list-disc pl-4 mt-1 space-y-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-700'}`}>
                <li>시간을 <span className="underline">더블클릭</span>하면 메모를 남길 수 있습니다.</li>
                <li>[+] 버튼으로 멤버를 추가하고, 쓰레기통으로 삭제하세요.</li>
                <li>스케줄 입력을 마치면 <span className="text-green-500 font-bold">✅ 완료</span> 버튼을 눌러주세요!</li>
              </ul>
            </div>
          </aside>
        )}

        {/* 스케줄 그리드 */}
        <section className={`${viewMode === 'final' ? 'col-span-4' : 'lg:col-span-3'}`}>
          {/* 페이지네이션 컨트롤 */}
          {totalPages > 1 && (
            <div className={`flex items-center justify-between mb-4 p-3 rounded-xl ${isDarkMode ? 'bg-gray-800' : 'bg-white border border-gray-200'}`}>
              <button
                onClick={() => setCurrentPage(p => Math.max(0, p - 1))}
                disabled={currentPage === 0}
                className={`px-4 py-2 rounded-lg font-bold flex items-center gap-2 transition ${currentPage === 0 ? 'bg-gray-700 text-gray-500 cursor-not-allowed' : 'bg-lime-400 text-black hover:bg-lime-500'}`}
              >
                <ChevronLeft size={16} /> 이전
              </button>
              
              <div className="text-sm font-semibold">
                <span className={isDarkMode ? 'text-lime-400' : 'text-indigo-600'}>{currentPage + 1}</span> / {totalPages} 페이지
                <span className="text-xs opacity-60 ml-2">
                  ({dateRange[0]?.label} ~ {dateRange[dateRange.length - 1]?.label})
                </span>
              </div>
              
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages - 1, p + 1))}
                disabled={currentPage === totalPages - 1}
                className={`px-4 py-2 rounded-lg font-bold flex items-center gap-2 transition ${currentPage === totalPages - 1 ? 'bg-gray-700 text-gray-500 cursor-not-allowed' : 'bg-lime-400 text-black hover:bg-lime-500'}`}
              >
                다음 <ChevronRight size={16} />
              </button>
            </div>
          )}

          <div className="overflow-x-auto pb-12">
            <div className={`min-w-[800px] ${viewMode === 'final' ? (isDarkMode ? 'p-8 bg-gray-900 rounded-xl' : 'p-8 bg-white text-black rounded-xl border-2 border-gray-400') : ''}`}>
              
              {/* 그리드 헤더 */}
              <div className={`grid gap-1 mb-4 pb-2 ${isDarkMode ? 'border-b-2 border-gray-700/20' : 'border-b-2 border-gray-400'}`} style={{ gridTemplateColumns: `100px repeat(${dateRange.length}, 1fr)` }}>
                <div className={`text-right text-sm self-end pb-2 pr-4 opacity-50 font-mono ${!isDarkMode ? 'text-gray-700' : ''}`}>TIME</div>
                {dateRange.map((dayInfo, idx) => (
                  <div key={idx} className="flex flex-col items-center pb-2 relative group">
                    <span className="text-xs opacity-70 font-semibold mb-1">{dayInfo.label}</span>
                    <span className={`text-2xl font-black ${dailyEvents[dayInfo.dayName] ? 'text-purple-500' : ''}`}>{dayInfo.dayName}</span>
                    
                    {dailyEvents[dayInfo.dayName] && <span className="text-[10px] px-2 py-0.5 rounded bg-purple-600 text-white mb-1 shadow-sm">{dailyEvents[dayInfo.dayName]}</span>}
                    
                    {/* 작업 모드일 때만 전체선택 버튼 표시 */}
                    {viewMode === 'work' && currentUser && (
                      <button onClick={() => handleToggleDay(dayInfo.dateKey)} className="mt-1 flex items-center gap-1 text-[10px] text-gray-500 hover:text-blue-500 bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
                        <CheckSquare size={10}/> 전체
                      </button>
                    )}
                    
                    <button onClick={() => {
                      const e=prompt('이벤트:'); 
                      if(e) {
                        const newEvents = {...dailyEvents, [dayInfo.dayName]:e};
                        updateProject({ dailyEvents: newEvents });
                      }
                    }} 
                      className="opacity-0 group-hover:opacity-100 absolute top-0 right-0 p-1 text-gray-400 hover:text-purple-500"><Plus size={14}/></button>
                  </div>
                ))}
              </div>

              {/* 그리드 바디 */}
              {timeSlots.map(time => (
                <div key={time} className={`grid gap-1 mb-1`} style={{ gridTemplateColumns: `100px repeat(${dateRange.length}, 1fr)` }}>
                  <div className={`flex items-center justify-end pr-4 font-mono border-r ${timeStep===30?'text-[10px]':'text-xs'} ${
                    isDarkMode ? 'text-gray-400 border-gray-700/20' : 'text-gray-700 border-gray-400'
                  }`}>
                    {time}
                  </div>
                  {dateRange.map((dayInfo, idx) => (
                    <div key={`${idx}-${time}`} className="relative h-full">
                      {renderCell(dayInfo, time)}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* 스케줄 확인 모드: 확정 스케줄 요약 (연속 시간 그룹화) */}
          {viewMode === 'final' && confirmedSlots.length > 0 && (
            <div className={`mt-6 p-6 rounded-2xl border ${isDarkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200 shadow-xl'}`}>
              <h3 className="text-xl font-bold flex items-center gap-2 mb-4 pb-3 border-b border-gray-700">
                <ClipboardList size={22} className="text-blue-500"/>
                📋 확정 스케줄 요약
              </h3>
              
              <ul className="space-y-3">
                {scheduleSummary.map((block, idx) => {
                  const memberNames = block.availableMembers.map(m => m.name);
                  const displayNames = memberNames.length > 3 
                    ? `${memberNames.slice(0, 3).join(', ')} 외 ${memberNames.length - 3}명`
                    : memberNames.join(', ');
                  
                  return (
                    <li 
                      key={idx}
                      className={`p-4 rounded-xl border ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-300'} hover:shadow-lg transition`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        {/* 날짜 & 시간 */}
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <span className="text-lg">📅</span>
                          <div>
                            <div className={`font-bold text-base ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                              {block.displayDate} ({block.dayName})
                            </div>
                            <div className={`text-sm font-semibold ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>
                              {block.startTime} ~ {block.endTime}
                              <span className="ml-2 text-xs opacity-70">
                                ({block.duration}시간)
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        {/* 참석자 */}
                        <div className="flex-1">
                          <div className={`text-xs mb-1 ${isDarkMode ? 'text-gray-500' : 'text-gray-600'}`}>참석 가능</div>
                          <div className={`font-bold ${isDarkMode ? 'text-green-400' : 'text-gray-900'}`}>
                            {displayNames || '없음'}
                          </div>
                          <div className={`text-xs opacity-60 mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                            총 {block.availableMembers.length}명
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              
              <div className={`mt-5 p-4 rounded-lg ${isDarkMode ? 'bg-blue-500/10 border border-blue-500/30' : 'bg-blue-50 border border-blue-300'}`}>
                <div className="flex items-center justify-between">
                  <p className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                    확정 날짜: <span className="text-blue-500">{new Set(confirmedSlots.map(s => s.split('-').slice(0, 3).join('-'))).size}</span>일
                  </p>
                  <p className={`text-sm font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                    총 확정 시간: <span className="text-blue-500">{(confirmedSlots.length * 0.5).toFixed(1)}</span>시간
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* 메모 모달 - 다중 댓글 시스템 (카카오톡 스타일) */}
      {memoModal.open && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={() => setMemoModal({ open: false, day: '', time: '', dateKey: '', memoList: [] })}>
          <div 
            className={`w-full max-w-2xl rounded-2xl shadow-2xl ${isDarkMode ? 'bg-gray-900 border border-gray-700' : 'bg-white border border-gray-200'} max-h-[85vh] flex flex-col`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* 헤더 */}
            <div className="flex justify-between items-center p-5 border-b border-gray-700">
              <div>
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <MessageCircle size={22} className="text-lime-400"/>
                  메모 & 댓글
                </h3>
                <p className="text-sm opacity-70 mt-1">{memoModal.day} {memoModal.time}</p>
              </div>
              <button 
                onClick={() => setMemoModal({ open: false, day: '', time: '', dateKey: '', memoList: [] })}
                className="text-gray-400 hover:text-white text-2xl leading-none"
              >
                ✕
              </button>
            </div>

            {/* 기존 메모 리스트 (스크롤 가능) */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3 min-h-[200px] max-h-[400px]">
              {memoModal.memoList && memoModal.memoList.length > 0 ? (
                memoModal.memoList.map((memo) => {
                  const colorClass = {
                    red: 'bg-red-500',
                    blue: 'bg-blue-500',
                    yellow: 'bg-yellow-500',
                    green: 'bg-green-500'
                  }[memo.color] || 'bg-gray-500';
                  
                  return (
                    <div 
                      key={memo.id} 
                      className={`p-4 rounded-xl border ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-gray-50 border-gray-200'} relative group hover:shadow-lg transition`}
                    >
                      {/* 색상 인디케이터 (좌측 바) */}
                      <div className={`absolute left-0 top-0 bottom-0 w-1.5 rounded-l-xl ${colorClass}`}></div>
                      
                      <div className="ml-3">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm">{memo.author}</span>
                            <span className="text-xs opacity-50">
                              {memo.timestamp ? new Date(memo.timestamp).toLocaleString('ko-KR', { 
                                month: 'short', 
                                day: 'numeric', 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              }) : ''}
                            </span>
                          </div>
                          <button
                            onClick={() => handleDeleteMemo(memo.id)}
                            className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-red-500 hover:text-white rounded transition"
                            title="이 메모 삭제"
                          >
                            <Trash2 size={14}/>
                          </button>
                        </div>
                        <p className="text-sm whitespace-pre-wrap leading-relaxed">{memo.text}</p>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-16 opacity-40">
                  <MessageCircle size={56} className="mx-auto mb-4 opacity-30"/>
                  <p className="text-sm">아직 작성된 메모가 없습니다.</p>
                  <p className="text-xs mt-1">아래에서 첫 메모를 작성해보세요!</p>
                </div>
              )}
            </div>

            {/* 새 메모 입력 영역 */}
            <div className="p-5 border-t border-gray-700 bg-gray-800/30">
              <div className="mb-3">
                <textarea
                  id="new-memo-text"
                  placeholder="새 메모를 입력하세요... (Shift+Enter로 줄바꿈)"
                  className={`w-full h-24 p-3 rounded-lg border resize-none ${isDarkMode ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500' : 'bg-gray-50 border-gray-300 text-gray-900'}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      const text = e.target.value;
                      const color = document.querySelector('input[name="new-memo-color"]:checked')?.value || 'red';
                      if (text.trim()) {
                        handleAddMemo(text, color);
                        e.target.value = '';
                      }
                    }
                  }}
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                {/* 색상 선택 */}
                <div className="flex gap-2">
                  {[
                    { name: 'red', class: 'bg-red-500', label: '빨강' },
                    { name: 'blue', class: 'bg-blue-500', label: '파랑' },
                    { name: 'yellow', class: 'bg-yellow-500', label: '노랑' },
                    { name: 'green', class: 'bg-green-500', label: '초록' }
                  ].map(color => (
                    <label key={color.name} className="cursor-pointer group/color" title={color.label}>
                      <input
                        type="radio"
                        name="new-memo-color"
                        value={color.name}
                        defaultChecked={color.name === 'red'}
                        className="hidden peer"
                      />
                      <div className={`w-9 h-9 rounded-full ${color.class} border-3 border-transparent peer-checked:border-white peer-checked:ring-2 peer-checked:ring-white/50 shadow-lg transition hover:scale-110`}></div>
                    </label>
                  ))}
                </div>

                {/* 버튼들 */}
                <div className="flex gap-2">
                  {memoModal.memoList && memoModal.memoList.length > 0 && (
                    <button
                      onClick={handleDeleteAllMemos}
                      className="px-3 py-2 bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg hover:bg-red-500 hover:text-white transition text-sm font-semibold"
                      title="모든 메모 삭제"
                    >
                      전체삭제
                    </button>
                  )}
                  <button
                    onClick={() => {
                      const text = document.getElementById('new-memo-text').value;
                      const color = document.querySelector('input[name="new-memo-color"]:checked')?.value || 'red';
                      if (text.trim()) {
                        handleAddMemo(text, color);
                        document.getElementById('new-memo-text').value = '';
                      }
                    }}
                    className="px-6 py-2 bg-lime-400 text-black font-bold rounded-lg hover:bg-lime-500 transition flex items-center gap-2 shadow-lg"
                  >
                    <Plus size={16}/> 추가
                  </button>
                  <button
                    onClick={() => setMemoModal({ open: false, day: '', time: '', dateKey: '', memoList: [] })}
                    className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition font-semibold"
                  >
                    닫기
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}