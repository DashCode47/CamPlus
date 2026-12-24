import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { colors } from '../../../../config/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HorizontalIcon } from '../../../../assets/svg/HorizontalIcon';
import { useOnboardingStore } from '../store/onboarding.store';
import { OnboardingStep } from '../../domain/entities/onboarding_step.entity';

import { OnboardingPreview } from '../components/OnboardingPreview';
import { Text } from '../../../../components/ui/Text';


const { width: SCREEN_WIDTH } = Dimensions.get('window');

const ONBOARDING_STEPS: OnboardingStep[] = [
    {
        id: 1,
        title: 'Tu día, de un vistazo',
        description: 'Carga tu horario y mira qué clase sigue, en qué aula y cuánto falta. Te avisamos 15 minutos antes.',
        preview: 'schedule',
    },
    {
        id: 2,
        title: 'Arma un plan en segundos',
        description: 'Fútbol, estudio o un café: propón la hora y el lugar, y otros estudiantes se unen.',
        preview: 'plans',
    },
    {
        id: 3,
        title: 'Confiesa sin dar tu nombre',
        description: 'Cuenta lo que pasa en el campus, reacciona y comenta. Los demás no ven quién lo escribió.',
        preview: 'confessions',
    },
];

export const OnboardingScreen = () => {
    const insets = useSafeAreaInsets();
    const scrollViewRef = useRef<ScrollView>(null);
    const [currentStep, setCurrentStep] = useState(0);
    const { completeOnboarding } = useOnboardingStore();

    const handleFinish = async () => {
        await completeOnboarding();
        // Navigation will be handled by RootNavigator observing onboarding store or context
        // Actually, RootNavigator current implementation relies on its own state. 
        // We will update RootNavigator to use the store.
    };

    const handleSkip = handleFinish;

    const handleNext = async () => {
        if (currentStep < ONBOARDING_STEPS.length - 1) {
            const nextStep = currentStep + 1;
            scrollViewRef.current?.scrollTo({
                x: nextStep * SCREEN_WIDTH,
                animated: true,
            });
            setCurrentStep(nextStep);
        } else {
            await handleFinish();
        }
    };

    const handleScroll = (event: any) => {
        const offsetX = event.nativeEvent.contentOffset.x;
        const step = Math.round(offsetX / SCREEN_WIDTH);
        setCurrentStep(step);
    };

    const renderLogo = () => (
        <View style={styles.logoContainer}>
            <HorizontalIcon width={140} height={28} />
        </View>
    );

    const renderStep = (step: OnboardingStep, index: number) => (
        <View key={step.id} style={styles.stepContainer}>
            <View style={styles.contentPlaceholder}><OnboardingPreview kind={step.preview} /></View>

            <View style={styles.paginationContainer}>
                {ONBOARDING_STEPS.map((_, idx) => (
                    <View
                        key={idx}
                        style={[
                            styles.paginationDot,
                            idx === index && styles.paginationDotActive,
                        ]}
                    />
                ))}
            </View>

            <Text style={styles.stepTitle}>{step.title}</Text>
            <Text style={styles.stepDescription}>{step.description}</Text>
        </View>
    );

    const isLast = currentStep === ONBOARDING_STEPS.length - 1;

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                {renderLogo()}

                <ScrollView
                    ref={scrollViewRef}
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    onScroll={handleScroll}
                    scrollEventThrottle={16}
                    style={styles.scrollView}>
                    {ONBOARDING_STEPS.map((step, index) => renderStep(step, index))}
                </ScrollView>

                <View style={[styles.buttonsContainer, { paddingBottom: insets.bottom + 20 }]}>
                    {!isLast && (
                        <TouchableOpacity
                            style={styles.skipButton}
                            onPress={handleSkip}
                            activeOpacity={0.8}>
                            <Text style={styles.skipButtonText}>Saltar</Text>
                        </TouchableOpacity>
                    )}
                    <TouchableOpacity
                        style={[
                            styles.nextButton,
                            isLast && styles.nextButtonFullWidth,
                        ]}
                        onPress={handleNext}
                        activeOpacity={0.8}>
                        <Text style={styles.nextButtonText}>{isLast ? 'Empezar' : 'Siguiente'}</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.white,
    },
    content: {
        flex: 1,
    },
    logoContainer: {
        alignItems: 'center',
        paddingTop: 40,
        paddingBottom: 20,
    },
    scrollView: {
        flex: 1,
    },
    stepContainer: {
        width: SCREEN_WIDTH,
        paddingHorizontal: 20,
        alignItems: 'center',
        justifyContent: 'flex-start',
        paddingTop: 20,
    },
    contentPlaceholder: {
        width: '100%',
        height: 300,
        backgroundColor: '#E3F0E9',
        borderRadius: 24,
        justifyContent: 'center',
        padding: 20,
        marginBottom: 24,
    },
    paginationContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
        marginBottom: 32,
    },
    paginationDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#E0E0E0',
    },
    paginationDotActive: {
        backgroundColor: colors.primary,
        width: 24,
    },
    stepTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: colors.primaryDark,
        textAlign: 'center',
        marginBottom: 16,
        paddingHorizontal: 20,
        lineHeight: 32,
    },
    stepDescription: {
        fontSize: 16,
        fontWeight: '400',
        color: colors.primaryDark,
        textAlign: 'center',
        paddingHorizontal: 20,
        lineHeight: 24,
    },
    buttonsContainer: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        paddingTop: 32,
        gap: 12,
    },
    skipButton: {
        flex: 1,
        backgroundColor: '#cde1d8',
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    skipButtonText: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.primary,
    },
    nextButton: {
        flex: 1,
        backgroundColor: colors.primary,
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    nextButtonFullWidth: {
        flex: 1,
    },
    nextButtonText: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.white,
    },
});
