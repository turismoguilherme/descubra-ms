// @ts-nocheck
/**
 * Testes para Diagnostic Service
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { analyzeBusinessProfile, generateRecommendations } from '@/services/diagnostic/analysisService';
import { QuestionnaireAnswers } from '@/types/diagnostic';

describe('Diagnostic Analysis Service', () => {
  const mockAnswers: QuestionnaireAnswers = {
    business_name: 'Hotel Teste',
    business_type: 'hospedagem',
    location: 'Campo Grande, MS',
    experience_years: '5_10',
    revenue_monthly: '50k_100k',
    occupancy_rate: 'ate_30',
    main_challenges: ['baixa_ocupacao', 'precos'],
    goals: 'aumentar_receita',
    technology_usage: ['sistema_reservas', 'redes_sociais'],
    marketing_channels: ['google_ads', 'redes_sociais'],
    digital_presence: '3',
    customer_service: '4',
    sustainability: 'basicas',
    budget: 'medium',
    timeline: '3-6_meses'
  };

  describe('analyzeBusinessProfile', () => {
    it('deve analisar perfil do negócio corretamente', async () => {
      const result = await analyzeBusinessProfile(mockAnswers);
      
      expect(result).toBeDefined();
      expect(result.businessProfile).toBeDefined();
      expect(result.businessProfile.strengths).toBeInstanceOf(Array);
      expect(result.businessProfile.weaknesses).toBeInstanceOf(Array);
      expect(result.businessProfile.opportunities).toBeInstanceOf(Array);
      expect(result.businessProfile.threats).toBeInstanceOf(Array);
      expect(result.businessProfile.potentialGrowth).toBeGreaterThanOrEqual(0);
      expect(result.businessProfile.potentialGrowth).toBeLessThanOrEqual(100);
    });

    it('deve gerar recomendações baseadas nos desafios', async () => {
      const result = await analyzeBusinessProfile(mockAnswers);
      
      expect(result.recommendations).toBeInstanceOf(Array);
      expect(result.recommendations.length).toBeGreaterThan(0);
      
      // Deve ter recomendação de Revenue Optimizer se desafio é ocupação
      if (mockAnswers.main_challenges.includes('baixa_ocupacao')) {
        const revenueRec = result.recommendations.find(r => r.id === 'revenue-optimizer');
        expect(revenueRec).toBeDefined();
      }
    });

    it('deve calcular score geral', async () => {
      const result = await analyzeBusinessProfile(mockAnswers);
      
      expect(result.overallScore).toBeGreaterThanOrEqual(0);
      expect(result.overallScore).toBeLessThanOrEqual(100);
    });

    it('deve criar plano de implementação em fases', async () => {
      const result = await analyzeBusinessProfile(mockAnswers);
      
      expect(result.implementationPlan).toBeDefined();
      expect(result.implementationPlan.phase1).toBeInstanceOf(Array);
      expect(result.implementationPlan.phase2).toBeInstanceOf(Array);
      expect(result.implementationPlan.phase3).toBeInstanceOf(Array);
    });

    it('deve manter métricas válidas quando não houver recomendações', async () => {
      const result = await analyzeBusinessProfile({ ...mockAnswers, main_challenges: [], goals: '' });

      expect(result.recommendations).toHaveLength(0);
      expect(result.estimatedROI).toBe(0);
      expect(Number.isFinite(result.overallScore)).toBe(true);
    });
  });

  describe('generateRecommendations', () => {
    it('deve gerar recomendações para hotel com baixa ocupação', () => {
      const answers: QuestionnaireAnswers = {
        ...mockAnswers,
        business_type: 'hospedagem',
        main_challenges: ['baixa_ocupacao']
      };
      
      const businessProfile = {
        strengths: [],
        weaknesses: ['Baixa ocupação'],
        opportunities: [],
        threats: [],
        potentialGrowth: 50,
        estimatedRevenue: 0,
        riskLevel: 'medium' as const,
        marketPosition: 'follower' as const
      };
      
      const recommendations = generateRecommendations(answers, businessProfile);
      
      expect(recommendations.length).toBeGreaterThan(0);
      const revenueRec = recommendations.find(r => r.id === 'revenue-optimizer');
      expect(revenueRec).toBeDefined();
    });

    it('deve gerar recomendações para restaurante', () => {
      const answers: QuestionnaireAnswers = {
        ...mockAnswers,
        business_type: 'gastronomia',
        main_challenges: ['precos']
      };
      
      const businessProfile = {
        strengths: [],
        weaknesses: [],
        opportunities: [],
        threats: [],
        potentialGrowth: 50,
        estimatedRevenue: 0,
        riskLevel: 'medium' as const,
        marketPosition: 'follower' as const
      };
      
      const recommendations = generateRecommendations(answers, businessProfile);
      
      expect(recommendations.length).toBeGreaterThan(0);
    });
  });
});

